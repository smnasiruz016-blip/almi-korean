# RR-480 · Render the listening clips of the 2026 TOPIK pack (content/pack2026) ONCE, offline, with
# the free Microsoft Edge voices (edge-tts: no key, no per-play cost). The app only plays the files.
#
#   python scripts/audio/render-pack2026.py              render every pack listening group with no clip yet
#   python scripts/audio/render-pack2026.py --only ID…   (re-)render these group ids
#   python scripts/audio/render-pack2026.py --dry-run    list what would be rendered
#   python scripts/audio/render-pack2026.py --jobs 4     groups rendered at the same time (default 4)
#   python scripts/audio/render-pack2026.py --replacements --only T1-M1-L-7 T1-M1-L-11   the round-3 replacement groups
#
# Needs: pip install edge-tts imageio-ffmpeg.
#
# EXACTLY AS TAGGED
# - Every turn is spoken by the voice the pack tags on THAT turn (turn["voice"]): ko-KR-SunHiNeural or
#   ko-KR-InJoonNeural. Nothing is mapped from a speaker label, so the clip cannot drift from the pack.
# - The text spoken is turn["text"], unchanged: audio never rewrites a script. The speaker label is
#   not spoken (it is a separate field in the pack).
# - ko-KR-HyunsuMultilingualNeural (the pack's narrator voice) IS in the Edge voice list (checked
#   20 Dec 2026), but no pack turn is tagged with it, so it is never used.
# - Turns are joined with 0.6 s of silence (the RR-439 renderer's gap). TOPIK I is read at -10 %
#   (the RR-439 beginner pace), TOPIK II at normal pace. No play count is baked in: one clip = one
#   hearing (the official play count is UNCONFIRMED and the app states none).
# - Output: public/audio/ko/<group_id>.mp3, 32 kbit/s mono 24 kHz (speech; ~60 % of RR-439's 48k size
#   for ~620 clips), plus an entry in src/data/audio-manifest.json written after every clip.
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
PACKS = [
    ("TOPIK_I", ROOT / "content" / "pack2026" / "KOREAN_pack_TOPIK1.json"),
    ("TOPIK_I", ROOT / "content" / "pack2026" / "KOREAN_pack_TOPIK1_M04-M10.json"),
    ("TOPIK_II", ROOT / "content" / "pack2026" / "KOREAN_pack_TOPIK2.json"),
    ("TOPIK_II", ROOT / "content" / "pack2026" / "KOREAN_pack_TOPIK2_M04-M10.json"),
]
MANIFEST = ROOT / "src" / "data" / "audio-manifest.json"
OUT = ROOT / "public" / "audio" / "ko"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
ALLOWED = {"ko-KR-SunHiNeural", "ko-KR-InJoonNeural"}
TURN_GAP = 0.6
RATE = {"TOPIK_I": "-10%", "TOPIK_II": "+0%"}
NO_WINDOW = 0x08000000 if sys.platform == "win32" else 0  # CREATE_NO_WINDOW: no console windows pop up


REPLACEMENTS = ROOT / "content" / "pack2026" / "KOREAN_TOPIK1_REPLACEMENTS.json"


def groups(replacements=False):
    # RR-480 round 3: --replacements renders the factory's replacement groups (TOPIK I) instead of the packs.
    # Use it with --only: only the replacements that build-bank.ts puts in a skipped slot are in the bank.
    if replacements:
        for g in json.loads(REPLACEMENTS.read_text(encoding="utf-8"))["groups"]:
            if "audio" not in g:  # RR-495: a reading replacement (TK1-M04-R-33) has no clip
                continue
            turns = [(t["voice"], t["text"]) for t in g["audio"]["turns"]]
            for v, _ in turns:
                if v not in ALLOWED:
                    raise SystemExit(f"{g['group_id']}: voice {v} is not a free Edge voice this renderer allows")
            yield "TOPIK_I", g["group_id"], turns
        return
    for track, path in PACKS:
        pack = json.loads(path.read_text(encoding="utf-8"))
        for mock in pack["mocks"]:
            for sec in mock["sections"]:
                if sec["section"] != "listening":
                    continue
                for g in sec["groups"]:
                    turns = [(t["voice"], t["text"]) for t in g["audio"]["turns"]]
                    for v, _ in turns:
                        if v not in ALLOWED:
                            raise SystemExit(f"{g['group_id']}: voice {v} is not a free Edge voice this renderer allows")
                    yield track, g["group_id"], turns


def run(args):
    r = subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", *args], capture_output=True, text=True, creationflags=NO_WINDOW)
    if r.returncode != 0:
        raise RuntimeError(f"ffmpeg failed: {r.stderr[-400:]}")


def duration(path):
    r = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path), "-f", "null", "-"], capture_output=True, text=True, creationflags=NO_WINDOW)
    m = re.findall(r"time=(\d+):(\d+):(\d+\.\d+)", r.stderr)
    if not m:
        raise RuntimeError(f"could not read the duration of {path}")
    h, mi, s = m[-1]
    return int(h) * 3600 + int(mi) * 60 + float(s)


async def synth(text, voice, rate, path):
    err = None
    for attempt in range(8):
        try:
            await asyncio.wait_for(edge_tts.Communicate(text, voice, rate=rate).save(str(path)), timeout=45)
            if path.stat().st_size > 0:
                return
        except Exception as e:  # network hiccup or timeout: retry
            err = e
        await asyncio.sleep(2 + attempt * 3)
    raise RuntimeError(f"edge-tts failed for {voice}: {err!r}")


async def render(track, gid, turns, tmp):
    parts = []
    for n, (voice, text) in enumerate(turns):
        p = tmp / f"t{n}.mp3"
        await synth(text, voice, RATE[track], p)
        parts.append(p)
    inputs, filters, labels = [], [], []
    trim = "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse"
    for i, p in enumerate(parts):
        inputs += ["-i", str(p)]
        filters.append(f"[{i}:a]aresample=24000,aformat=channel_layouts=mono,{trim}[a{i}]")
        labels.append(f"[a{i}]")
        if i < len(parts) - 1:
            filters.append(f"anullsrc=r=24000:cl=mono,atrim=duration={TURN_GAP}[s{i}]")
            labels.append(f"[s{i}]")
    filters.append(f"{''.join(labels)}concat=n={len(labels)}:v=0:a=1[out]")
    out = OUT / f"{gid}.mp3"
    await asyncio.to_thread(run, [*inputs, "-filter_complex", ";".join(filters), "-map", "[out]", "-ac", "1", "-ar", "24000", "-b:a", "32k", "-y", str(out)])
    return out


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", nargs="*")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--jobs", type=int, default=4)
    ap.add_argument("--replacements", action="store_true")
    a = ap.parse_args()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    clips = manifest["clips"]
    todo = [g for g in groups(a.replacements) if (g[1] in a.only if a.only else g[1] not in clips)]
    print(f"{len(todo)} clip(s) to render", flush=True)
    if a.dry_run:
        for t, gid, turns in todo[:50]:
            print("  ", t, gid, len(turns), "turn(s)")
        return
    OUT.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(a.jobs)
    done = 0
    failed = []

    async def one(track, gid, turns):
        nonlocal done
        async with sem:
            try:
                with tempfile.TemporaryDirectory() as t:
                    out = await render(track, gid, turns, pathlib.Path(t))
                    secs = await asyncio.to_thread(duration, out)
            except Exception as e:
                failed.append(gid)
                print(f"  FAILED {gid}: {e}", flush=True)
                return
            clips[gid] = {
                "url": f"/audio/ko/{gid}.mp3",
                "durationSec": round(secs),
                "voice": "edge-tts:" + "+".join(sorted({v for v, _ in turns})),
                "bytes": out.stat().st_size,
                "plays": 1,
            }
            # written after every clip, so an interrupted run keeps what it made
            MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            done += 1
            if done % 20 == 0 or done == len(todo):
                print(f"  [{done}/{len(todo)}] {gid}  {round(secs)}s", flush=True)

    await asyncio.gather(*(one(*g) for g in todo))
    print(f"done: {done} rendered, {len(failed)} failed {failed[:20]}", flush=True)
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
