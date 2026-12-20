# RR-480 · Render the Speaking pack audio ONCE, offline, with the free Edge voices exactly as tagged
# (content/pack2026/KOREAN_pack_SPEAKING.json): each task's prompt (prompt_voice), the task-4 dialogue
# (each line on its own tagged voice), and the mid and high model answers (their tagged voice).
#
#   python scripts/audio/render-speaking.py [--jobs 5] [--dry-run]
#
# Output: public/audio/ko/speaking/<task_id>-prompt.mp3, -dialogue.mp3, -mid.mp3, -high.mp3 (32 kbit/s mono)
# and src/data/speaking-audio.json {file: {durationSec, bytes, voice}}. The text spoken is the pack text,
# unchanged. Nothing is synthesised at runtime.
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
PACK = ROOT / "content" / "pack2026" / "KOREAN_pack_SPEAKING.json"
OUT = ROOT / "public" / "audio" / "ko" / "speaking"
MANIFEST = ROOT / "src" / "data" / "speaking-audio.json"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
ALLOWED = {"ko-KR-SunHiNeural", "ko-KR-InJoonNeural"}
NO_WINDOW = 0x08000000 if sys.platform == "win32" else 0
TRIM = "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse"


def jobs():
    pack = json.loads(PACK.read_text(encoding="utf-8"))
    for s in pack["sets"]:
        for t in s["tasks"]:
            a = t["audio"]
            yield f"{t['task_id']}-prompt", [(a["prompt_voice"], a["prompt_text"])]
            if a.get("dialogue"):
                yield f"{t['task_id']}-dialogue", [(d["voice"], d["text"]) for d in a["dialogue"]]
            for lv in ("mid", "high"):
                m = t["model_answers"][lv]
                yield f"{t['task_id']}-{lv}", [(m["voice"], m["text"])]


def ffmpeg(args):
    r = subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", *args], capture_output=True, text=True, creationflags=NO_WINDOW)
    if r.returncode != 0:
        raise RuntimeError(r.stderr[-300:])


def duration(path):
    r = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path), "-f", "null", "-"], capture_output=True, text=True, creationflags=NO_WINDOW)
    m = re.findall(r"time=(\d+):(\d+):(\d+\.\d+)", r.stderr)
    h, mi, s = m[-1]
    return int(h) * 3600 + int(mi) * 60 + float(s)


async def synth(text, voice, path):
    err = None
    for attempt in range(8):
        try:
            await asyncio.wait_for(edge_tts.Communicate(text, voice).save(str(path)), timeout=60)
            if path.stat().st_size > 0:
                return
        except Exception as e:
            err = e
        await asyncio.sleep(2 + attempt * 3)
    raise RuntimeError(f"edge-tts failed for {voice}: {err!r}")


async def render(name, turns, tmp):
    parts = []
    for n, (voice, text) in enumerate(turns):
        if voice not in ALLOWED:
            raise RuntimeError(f"{name}: voice {voice} not allowed")
        p = tmp / f"t{n}.mp3"
        await synth(text, voice, p)
        parts.append(p)
    inputs, filters, labels = [], [], []
    for i, p in enumerate(parts):
        inputs += ["-i", str(p)]
        filters.append(f"[{i}:a]aresample=24000,aformat=channel_layouts=mono,{TRIM}[a{i}]")
        labels.append(f"[a{i}]")
        if i < len(parts) - 1:
            filters.append(f"anullsrc=r=24000:cl=mono,atrim=duration=0.6[s{i}]")
            labels.append(f"[s{i}]")
    filters.append(f"{''.join(labels)}concat=n={len(labels)}:v=0:a=1[out]")
    out = OUT / f"{name}.mp3"
    await asyncio.to_thread(ffmpeg, [*inputs, "-filter_complex", ";".join(filters), "-map", "[out]", "-ac", "1", "-ar", "24000", "-b:a", "32k", "-y", str(out)])
    return out


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--jobs", type=int, default=5)
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {}
    todo = [j for j in jobs() if j[0] not in manifest]
    print(f"{len(todo)} clip(s) to render", flush=True)
    if a.dry_run:
        return
    OUT.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(a.jobs)
    failed, done = [], 0

    async def one(name, turns):
        nonlocal done
        async with sem:
            try:
                with tempfile.TemporaryDirectory() as t:
                    out = await render(name, turns, pathlib.Path(t))
                    secs = await asyncio.to_thread(duration, out)
            except Exception as e:
                failed.append(name)
                print(f"  FAILED {name}: {e}", flush=True)
                return
            manifest[name] = {"url": f"/audio/ko/speaking/{name}.mp3", "durationSec": round(secs), "bytes": out.stat().st_size, "voice": "edge-tts:" + "+".join(sorted({v for v, _ in turns}))}
            MANIFEST.write_text(json.dumps(dict(sorted(manifest.items())), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            done += 1
            if done % 25 == 0 or done == len(todo):
                print(f"  [{done}/{len(todo)}] {name} {round(secs)}s", flush=True)

    await asyncio.gather(*(one(*j) for j in todo))
    print(f"done: {done} rendered, {len(failed)} failed {failed[:20]}", flush=True)
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
