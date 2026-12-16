// RR-439 CONTENT GATE — reads what production serves: src/data/items-batch1.json (the bundled bank
// the pages load), src/data/audio-manifest.json + public/audio/ko (the clips), src/lib/mock-forms.ts
// (the mock forms), and the source of every module the practice and mock pages import.
//
//   npx tsx scripts/gates/rr439-content.ts                 the real bank — must be GREEN
//   npx tsx scripts/gates/rr439-content.ts --red=<fault>   one injected fault, in memory only — must be RED
//   npx tsx scripts/gates/rr439-content.ts --red=all       every fault, one at a time — each must be RED
//
// Faults: count · options · answer · balance · audio · eps-plays · model · q53 · q54 · duplicate · import · mock
// Nothing is written: a fault is applied to an in-memory copy, never to a file.
//
// RULES
//  C1 COUNTS    TOPIK I L30 R40 · TOPIK II L50 R50 W60 (15 each for Tasks 51–54) · EPS L40 R40 = 310;
//               taskType is one of MCQ/MATCHING/ORDERING/CLOZE (objective) or WRITING.
//  C2 OPTIONS   every objective question has exactly 4 options and its answer is one of them.
//  C3 BALANCE   for the RR-439 items, the answer positions in each group differ by at most 1.
//               (The 92 Batch-1 items were authored before this rule and are not balanced in stored
//               order; the app shuffles option order on screen, which answer-position-gate.ts checks.)
//  C4 AUDIO     every listening item has a clip in the manifest; a local clip's file exists in
//               public/ with the recorded size; every EPS item has playCount 2 and its clip plays 2.
//  C5 MODEL     every writing item (60) has a model answer: Tasks 51/52 a model for ㉠ and ㉡;
//               Tasks 53/54 three band samples; the top sample is 200–300 characters for Task 53
//               and 600–700 for Task 54 (line breaks not counted, as the pack counts them).
//  C6 TITLES    no two items share a title.
//  C7 NO LIVE   no module reachable from the practice and mock pages imports an AI SDK, a TTS engine
//               or the browser speech API. (The existing Writing feedback route, /api/ko/writing, is
//               a separate server route and is not imported by any page.)
//  C8 MOCKS     TOPIK I mock L30 R40; TOPIK II mock L50 + Tasks 51–54 one each + R50; EPS forms A and
//               B each R20 + L20, and the two forms share no item.
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { topikMockSection, epsMockSection } from "../../src/lib/mock-forms";
import type { BankItem } from "../../src/lib/items";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
type Clip = { url: string; durationSec: number; voice: string; bytes: number; plays?: number };
type Manifest = { engine: string; bitrate: string; clips: Record<string, Clip> };

const EXPECT: Record<string, number> = {
  "TOPIK_I/LISTENING": 30, "TOPIK_I/READING": 40,
  "TOPIK_II/LISTENING": 50, "TOPIK_II/READING": 50, "TOPIK_II/WRITING": 60,
  "EPS_TOPIK/LISTENING": 40, "EPS_TOPIK/READING": 40,
};
const OBJECTIVE_TYPES = new Set(["MCQ", "MATCHING", "ORDERING", "CLOZE"]);
const PAGE_ENTRIES = [
  "src/app/practice/page.tsx",
  "src/app/practice/[track]/[section]/page.tsx",
  "src/app/mock/page.tsx",
  "src/app/mock/[track]/page.tsx",
];
const LIVE_IMPORT = /^(@anthropic-ai\/sdk|openai|@ai-sdk\/|ai$|edge-tts|microsoft-cognitiveservices-speech-sdk|@google-cloud\/text-to-speech|elevenlabs)/;
const LIVE_LOCAL = /(writing-grader|lib\/ai\/)/;
const SPEECH_API = /\bspeechSynthesis\b|\bSpeechSynthesisUtterance\b/;

// ── the sources, read once ──────────────────────────────────────────────────
const bank: BankItem[] = JSON.parse(readFileSync(join(ROOT, "src", "data", "items-batch1.json"), "utf8"));
const manifest: Manifest = JSON.parse(readFileSync(join(ROOT, "src", "data", "audio-manifest.json"), "utf8"));
const rr439Titles = new Set<string>(
  Object.values(JSON.parse(readFileSync(join(ROOT, "scripts", "seed", "raw", "rr439", "almikorean_rr439_content.json"), "utf8")).newItems as Record<string, { title: string }[]>)
    .flat()
    .map((i) => i.title),
);

/** every module the practice and mock pages reach, as {path: source} */
function pageSources(): Map<string, string> {
  const out = new Map<string, string>();
  const queue = PAGE_ENTRIES.map((p) => join(ROOT, p));
  while (queue.length) {
    const file = queue.shift()!;
    if (out.has(file)) continue;
    const src = readFileSync(file, "utf8");
    out.set(file, src);
    for (const m of src.matchAll(/(?:import|export)\s[^'"]*?from\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g)) {
      const spec = m[1] ?? m[2];
      let base: string | null = null;
      if (spec.startsWith("@/")) base = join(ROOT, "src", spec.slice(2));
      else if (spec.startsWith(".")) base = resolve(dirname(file), spec);
      if (!base) { out.set(`${file}::${spec}`, `__PACKAGE__ ${spec}`); continue; }
      for (const cand of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")]) {
        if (existsSync(cand) && statSync(cand).isFile() && /\.(ts|tsx)$/.test(cand)) { queue.push(cand); break; }
      }
    }
  }
  return out;
}

type World = { bank: BankItem[]; manifest: Manifest; sources: Map<string, string>; mocks: Record<string, BankItem[]> };

function mocksOf(b: BankItem[]): Record<string, BankItem[]> {
  return {
    "TOPIK_I/LISTENING": topikMockSection("TOPIK_I", "LISTENING", b),
    "TOPIK_I/READING": topikMockSection("TOPIK_I", "READING", b),
    "TOPIK_II/LISTENING": topikMockSection("TOPIK_II", "LISTENING", b),
    "TOPIK_II/WRITING": topikMockSection("TOPIK_II", "WRITING", b),
    "TOPIK_II/READING": topikMockSection("TOPIK_II", "READING", b),
    "EPS-A/READING": epsMockSection("a", "READING", b),
    "EPS-A/LISTENING": epsMockSection("a", "LISTENING", b),
    "EPS-B/READING": epsMockSection("b", "READING", b),
    "EPS-B/LISTENING": epsMockSection("b", "LISTENING", b),
  };
}

const chars = (s: string) => Array.from(s.replace(/\r?\n/g, "")).length;

// ── the checks, pure over a World ───────────────────────────────────────────
export function check(w: World): string[] {
  const f: string[] = [];
  // C1
  const by: Record<string, number> = {};
  for (const i of w.bank) by[`${i.track}/${i.section}`] = (by[`${i.track}/${i.section}`] ?? 0) + 1;
  for (const [k, n] of Object.entries(EXPECT)) if ((by[k] ?? 0) !== n) f.push(`C1 COUNTS  ${k} has ${by[k] ?? 0}, expected ${n}`);
  for (const k of Object.keys(by)) if (!(k in EXPECT)) f.push(`C1 COUNTS  unexpected group ${k} (${by[k]})`);
  if (w.bank.length !== 310) f.push(`C1 COUNTS  total ${w.bank.length}, expected 310`);
  const perTask: Record<number, number> = {};
  for (const i of w.bank) {
    if (i.section === "WRITING") {
      if (i.taskType !== "WRITING") f.push(`C1 COUNTS  ${i.title} is WRITING with taskType ${i.taskType}`);
      const t = i.payload.writing?.taskNumber ?? 0;
      perTask[t] = (perTask[t] ?? 0) + 1;
    } else if (!OBJECTIVE_TYPES.has(i.taskType)) f.push(`C1 COUNTS  ${i.title} has taskType ${i.taskType}`);
  }
  for (const t of [51, 52, 53, 54]) if (perTask[t] !== 15) f.push(`C1 COUNTS  Task ${t} has ${perTask[t] ?? 0}, expected 15`);
  // C2 + C3
  const pos: Record<string, number[]> = {};
  for (const i of w.bank) {
    if (i.section === "WRITING") continue;
    for (const q of i.payload.questions ?? []) {
      if (q.options.length !== 4) f.push(`C2 OPTIONS ${i.title} ${q.id} has ${q.options.length} options`);
      const at = q.options.findIndex((o) => o.id === q.answer);
      if (at < 0) f.push(`C2 OPTIONS ${i.title} ${q.id} answer "${q.answer}" is not an option`);
      if (rr439Titles.has(i.title) && at >= 0) (pos[`${i.track}/${i.section}`] ??= [0, 0, 0, 0])[at]++;
    }
  }
  for (const [g, c] of Object.entries(pos)) if (Math.max(...c) - Math.min(...c) > 1) f.push(`C3 BALANCE ${g} (RR-439 items) answer positions ${c.join("/")} differ by more than 1`);
  // C4
  for (const i of w.bank.filter((x) => x.section === "LISTENING")) {
    const c = w.manifest.clips[i.title];
    if (!c) { f.push(`C4 AUDIO   ${i.title} has no clip`); continue; }
    if (c.url.startsWith("/")) {
      const file = join(ROOT, "public", ...c.url.slice(1).split("/"));
      if (!existsSync(file)) f.push(`C4 AUDIO   ${i.title} clip file missing: public${c.url}`);
      else if (statSync(file).size !== c.bytes) f.push(`C4 AUDIO   ${i.title} clip is ${statSync(file).size} bytes, manifest says ${c.bytes}`);
    } else if (!/^https:\/\/\S+\.mp3$/.test(c.url)) f.push(`C4 AUDIO   ${i.title} clip url is not a bundled file or an https mp3`);
    if (!(c.durationSec > 0)) f.push(`C4 AUDIO   ${i.title} clip has no duration`);
    if (i.track === "EPS_TOPIK") {
      if (i.payload.playCount !== 2) f.push(`C4 AUDIO   ${i.title} playCount is ${i.payload.playCount}, expected 2`);
      if (c.plays !== 2) f.push(`C4 AUDIO   ${i.title} clip plays ${c.plays ?? 1} time(s), expected 2`);
    }
  }
  // C5
  for (const i of w.bank.filter((x) => x.section === "WRITING")) {
    const m = i.payload.modelAnswer;
    const t = i.payload.writing?.taskNumber;
    if (!m) { f.push(`C5 MODEL   ${i.title} has no modelAnswer`); continue; }
    if (t === 51 || t === 52) {
      if (m.kind !== "blanks" || m.blanks.length !== 2 || !m.blanks.every((b) => b.model.trim())) f.push(`C5 MODEL   ${i.title} needs a model for ㉠ and ㉡`);
    } else {
      if (m.kind !== "samples" || m.samples.map((s) => s.band).join() !== "TOP,MID,LOW") { f.push(`C5 MODEL   ${i.title} needs TOP/MID/LOW samples`); continue; }
      const top = chars(m.samples[0].text);
      const [lo, hi] = t === 53 ? [200, 300] : [600, 700];
      if (top < lo || top > hi) f.push(`C5 MODEL   ${i.title} Task ${t} top sample is ${top} characters, expected ${lo}–${hi}`);
    }
  }
  // C6
  const seen = new Set<string>();
  for (const i of w.bank) { if (seen.has(i.title)) f.push(`C6 TITLES  duplicate title ${i.title}`); seen.add(i.title); }
  // C7
  for (const [file, src] of w.sources) {
    if (src.startsWith("__PACKAGE__ ")) {
      const spec = src.slice(12);
      if (LIVE_IMPORT.test(spec)) f.push(`C7 NO LIVE ${file.split("::")[0].replace(ROOT, ".")} imports ${spec}`);
      continue;
    }
    if (LIVE_LOCAL.test(file.replace(/\\/g, "/"))) f.push(`C7 NO LIVE a page reaches ${file.replace(ROOT, ".")}`);
    if (SPEECH_API.test(src)) f.push(`C7 NO LIVE ${file.replace(ROOT, ".")} uses the browser speech API`);
  }
  // C8
  const want: Record<string, number> = {
    "TOPIK_I/LISTENING": 30, "TOPIK_I/READING": 40, "TOPIK_II/LISTENING": 50, "TOPIK_II/WRITING": 4, "TOPIK_II/READING": 50,
    "EPS-A/READING": 20, "EPS-A/LISTENING": 20, "EPS-B/READING": 20, "EPS-B/LISTENING": 20,
  };
  for (const [k, n] of Object.entries(want)) if ((w.mocks[k]?.length ?? 0) !== n) f.push(`C8 MOCKS   ${k} has ${w.mocks[k]?.length ?? 0}, expected ${n}`);
  const tasks = (w.mocks["TOPIK_II/WRITING"] ?? []).map((i) => i.payload.writing?.taskNumber).join();
  if (tasks !== "51,52,53,54") f.push(`C8 MOCKS   TOPIK II writing tasks are ${tasks}, expected 51,52,53,54`);
  const a = new Set([...(w.mocks["EPS-A/READING"] ?? []), ...(w.mocks["EPS-A/LISTENING"] ?? [])].map((i) => i.title));
  for (const i of [...(w.mocks["EPS-B/READING"] ?? []), ...(w.mocks["EPS-B/LISTENING"] ?? [])]) if (a.has(i.title)) f.push(`C8 MOCKS   ${i.title} is in both EPS forms`);
  return f;
}

// ── fault injection (in memory) ─────────────────────────────────────────────
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const FAULTS: Record<string, (w: World) => void> = {
  count: (w) => { w.bank.splice(w.bank.findIndex((i) => i.track === "EPS_TOPIK"), 1); },
  options: (w) => { w.bank.find((i) => i.title === "TI-L-19-bakery-cake")!.payload.questions![0].options.pop(); },
  answer: (w) => { w.bank.find((i) => i.title === "EPS-R01")!.payload.questions![0].answer = "z"; },
  balance: (w) => { for (const i of w.bank.filter((x) => x.track === "EPS_TOPIK" && x.section === "READING").slice(0, 4)) i.payload.questions![0].answer = i.payload.questions![0].options[0].id; },
  audio: (w) => { delete w.manifest.clips["TII-L-19-printer-broken"]; },
  "eps-plays": (w) => { w.bank.find((i) => i.title === "EPS-L05")!.payload.playCount = 1; },
  model: (w) => { delete w.bank.find((i) => i.title === "TII-W-51-01-email-request")!.payload.modelAnswer; },
  q53: (w) => { const m = w.bank.find((i) => i.payload.writing?.taskNumber === 53)!.payload.modelAnswer!; if (m.kind === "samples") m.samples[0].text = m.samples[0].text.slice(0, 150); },
  q54: (w) => { const m = w.bank.find((i) => i.payload.writing?.taskNumber === 54)!.payload.modelAnswer!; if (m.kind === "samples") m.samples[0].text += m.samples[0].text; },
  duplicate: (w) => { w.bank.push(clone(w.bank[0])); },
  import: (w) => { const k = [...w.sources.keys()].find((p) => p.endsWith("PracticeRunner.tsx"))!; w.sources.set(`${k}::@anthropic-ai/sdk`, "__PACKAGE__ @anthropic-ai/sdk"); },
  mock: (w) => { w.mocks["EPS-B/READING"] = w.mocks["EPS-A/READING"]; },
};

const RULE_OF: Record<string, string> = {
  count: "C1", options: "C2", answer: "C2", balance: "C3", audio: "C4", "eps-plays": "C4",
  model: "C5", q53: "C5", q54: "C5", duplicate: "C6", import: "C7", mock: "C8",
};

function world(): World {
  const b = clone(bank);
  return { bank: b, manifest: clone(manifest), sources: pageSources(), mocks: mocksOf(b) };
}

const redArg = process.argv.find((a) => a.startsWith("--red="))?.slice(6);
if (!redArg) {
  const fails = check(world());
  console.log(`\n=== RR-439 content gate — real bank (${bank.length} items, ${Object.keys(manifest.clips).length} clips, ${pageSources().size} page modules) ===`);
  if (fails.length) { for (const x of fails) console.error(`  ✗ ${x}`); console.error(`\n✗ ${fails.length} failure(s)`); process.exit(1); }
  console.log("✓ C1 counts · C2 options · C3 balance · C4 audio · C5 model answers · C6 titles · C7 no live AI/TTS · C8 mock forms");
  process.exit(0);
}
const names = redArg === "all" ? Object.keys(FAULTS) : [redArg];
let stillGreen = 0;
for (const n of names) {
  const inject = FAULTS[n];
  if (!inject) { console.error(`unknown fault "${n}" (have: ${Object.keys(FAULTS).join(", ")})`); process.exit(2); }
  const w = world();
  inject(w);
  if (n === "count" || n === "duplicate") w.mocks = mocksOf(w.bank);
  // the fault must be caught by ITS OWN rule, not only by a side effect on another one
  const own = check(w).filter((x) => x.startsWith(RULE_OF[n]));
  console.log(`${own.length ? "RED  " : "GREEN"} --red=${n}${own.length ? `  → ${own[0]}` : `  ✗ rule ${RULE_OF[n]} did NOT catch this fault`}`);
  if (!own.length) stillGreen++;
}
// --red succeeds (exit 0) only when every injected fault turned the gate RED
process.exit(stillGreen ? 1 : 0);
