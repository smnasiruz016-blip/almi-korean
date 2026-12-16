# RR-439 · Render the listening clips that do not have one yet, with the free Microsoft Edge voices
# (edge-tts, no key, no per-play cost). Run once, offline; the app only ever plays the files.
#
#   python scripts/audio/render-edge.py            render every listening item missing from the manifest
#   python scripts/audio/render-edge.py --only TITLE [TITLE…]
#   python scripts/audio/render-edge.py --dry-run  list what would be rendered
#
# Needs: pip install edge-tts imageio-ffmpeg (imageio-ffmpeg ships the ffmpeg binary).
#
# WHAT IT DOES
# - Voices by SPEAKER ROLE, taken from the line prefix: 남자 → ko-KR-InJoonNeural, 여자 → ko-KR-SunHiNeural.
#   A line with no prefix falls back to the item's single speakers[] voice. The prefix itself is cut
#   off before synthesis, so a speaker label is never spoken.
# - Turns are joined with 0.6 s of silence.
# - EPS items (payload.playCount 2) are rendered as: the whole script, pauseBetweenPlaysSec (2 s)
#   of silence, the whole script again — so one press of play gives both hearings, and nothing is
#   repeated or synthesised in the browser.
# - TOPIK I is read at -10 % (the beginner pace the MeloTTS clips used); TOPIK II and EPS at normal pace.
# - Output: public/audio/ko/<title>.mp3 (48 kbit/s mono, served as a static file with the app), and
#   an entry in src/data/audio-manifest.json. Existing manifest entries (the 36 MeloTTS clips on
#   Vercel Blob) are kept as they are.
import argparse
import asyncio
import json
import pathlib
import re
import subprocess
import sys
import tempfile

import edge_tts
import imageio_ffmpeg

ROOT = pathlib.Path(__file__).resolve().parents[2]
BANK = ROOT / "src" / "data" / "items-batch1.json"
MANIFEST = ROOT / "src" / "data" / "audio-manifest.json"
OUT = ROOT / "public" / "audio" / "ko"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

VOICE = {"남자": "ko-KR-InJoonNeural", "여자": "ko-KR-SunHiNeural"}
VOICE_BY_GENDER = {"male": "ko-KR-InJoonNeural", "female": "ko-KR-SunHiNeural"}
PREFIX = re.compile(r"^\s*(남자|여자)\s*[:：]\s*")
TURN_GAP = 0.6
RATE = {"TOPIK_I": "-10%", "TOPIK_II": "+0%", "EPS_TOPIK": "+0%"}
NO_WINDOW = 0x08000000 if sys.platform == "win32" else 0  # CREATE_NO_WINDOW: no console windows pop up


def turns(item):
    """[(voice, text)] with the speaker label removed from the text."""
    speakers = item["payload"].get("speakers") or []
    fallback = VOICE_BY_GENDER.get(speakers[0]["voice"]) if len(speakers) == 1 else None
    out = []
    for line in item["payload"]["audioScript"].split("\n"):
        if not line.strip():
            continue
        m = PREFIX.match(line)
        if m:
            out.append((VOICE[m.group(1)], line[m.end():].strip()))
        elif fallback:
            out.append((fallback, line.strip()))
        else:
            raise SystemExit(f"{item['title']}: a line has no 남자/여자 prefix and the item has no single speaker: {line[:40]!r}")
    return out


def run(args):
    r = subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", *args], capture_output=True, text=True, creationflags=NO_WINDOW)
    if r.returncode != 0:
        raise SystemExit(f"ffmpeg failed: {r.stderr[-400:]}")


def duration(path):
    r = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path), "-f", "null", "-"], capture_output=True, text=True, creationflags=NO_WINDOW)
    m = re.findall(r"time=(\d+):(\d+):(\d+\.\d+)", r.stderr)
    if not m:
        raise SystemExit(f"could not read the duration of {path}")
    h, mi, s = m[-1]
    return int(h) * 3600 + int(mi) * 60 + float(s)


async def synth(text, voice, rate, path):
    err = None
    for attempt in range(6):
        try:
            # a stalled websocket never raises on its own, so every request gets a hard limit
            await asyncio.wait_for(edge_tts.Communicate(text, voice, rate=rate).save(str(path)), timeout=45)
            if path.stat().st_size > 0:
                return
        except Exception as e:  # network hiccup or timeout: retry
            err = e
        await asyncio.sleep(2 + attempt * 3)
    raise SystemExit(f"edge-tts failed for {voice}: {err!r}")


async def render(item, tmp):
    rate = RATE[item["track"]]
    parts = []
    for n, (voice, text) in enumerate(turns(item)):
        p = tmp / f"t{n}.mp3"
        await synth(text, voice, rate, p)
        parts.append(p)
    plays = int(item["payload"].get("playCount") or 1)
    pause = float(item["payload"].get("pauseBetweenPlaysSec") or 0)
    # one filter graph: turns with TURN_GAP between them; the whole sequence again after `pause` when plays = 2
    inputs, chain = [], []
    for p in parts:
        inputs += ["-i", str(p)]
    seq = []
    for i in range(len(parts)):
        seq.append(f"[{i}:a]")
        if i < len(parts) - 1:
            seq.append("GAP")
    full = []
    for k in range(plays):
        full += seq
        if k < plays - 1:
            full.append("PAUSE")
    labels, filters, g = [], [], 0
    for tok in full:
        if tok in ("GAP", "PAUSE"):
            secs = TURN_GAP if tok == "GAP" else pause
            lab = f"[s{g}]"
            filters.append(f"anullsrc=r=24000:cl=mono,atrim=duration={secs}{lab}")
            labels.append(lab)
            g += 1
        else:
            idx = int(tok[1:tok.index(":")])
            lab = f"[a{len(labels)}]"
            # edge-tts pads each turn with up to ~1 s of silence at both ends; trim it, so the gaps
            # are exactly TURN_GAP between turns and `pause` between the two plays
            trim = "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse"
            filters.append(f"{tok}aresample=24000,aformat=channel_layouts=mono,{trim}{lab}")
            labels.append(lab)
    filters.append(f"{''.join(labels)}concat=n={len(labels)}:v=0:a=1[out]")
    out = OUT / f"{item['title']}.mp3"
    run([*inputs, "-filter_complex", ";".join(filters), "-map", "[out]", "-ac", "1", "-ar", "24000", "-b:a", "48k", "-y", str(out)])
    return out, plays


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", nargs="*")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    bank = json.loads(BANK.read_text(encoding="utf-8"))
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    clips = manifest["clips"]
    todo = [i for i in bank if i["section"] == "LISTENING" and (i["title"] in (a.only or []) if a.only else i["title"] not in clips)]
    print(f"{len(todo)} clip(s) to render")
    if a.dry_run:
        for i in todo:
            print("  ", i["track"], i["title"], len(turns(i)), "turn(s)")
        return
    OUT.mkdir(parents=True, exist_ok=True)
    for n, item in enumerate(todo, 1):
        with tempfile.TemporaryDirectory() as t:
            out, plays = await render(item, pathlib.Path(t))
        voices = sorted({v for v, _ in turns(item)})
        clips[item["title"]] = {
            "url": f"/audio/ko/{item['title']}.mp3",
            "durationSec": round(duration(out)),
            "voice": "edge-tts:" + "+".join(voices),
            "bytes": out.stat().st_size,
            "plays": plays,
        }
        # written after every clip, so an interrupted run keeps what it made
        MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"  [{n}/{len(todo)}] {item['title']}  {clips[item['title']]['durationSec']}s  plays={plays}")
    print("done")


if __name__ == "__main__":
    asyncio.run(main())
