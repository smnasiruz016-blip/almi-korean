// RR-441 gate — mock transcripts stay hidden until Finish; the Writing picker is grouped by task.
//
//   tsx scripts/gates/rr441-mock-transcript.ts            GREEN on the real code
//   tsx scripts/gates/rr441-mock-transcript.ts --red=all  inject each fault in memory; every one must be caught
//                                                         by ITS OWN rule (exit 0 only if all turn RED)
//
// Rules
//  T1 MOCK PROPS   every item the mock pages build (TOPIK I, TOPIK II, EPS A, EPS B — through
//                  toMockItem, the function the page calls) carries NO listening script, so the
//                  script is not in the HTML or the client props before Finish.
//  T2 MOCK PAGE    the mock page builds every section with toMockItem and never with toRunnerItem.
//  T3 LIVE VIEW    in MockRunner and EpsMockRunner, a <ListeningAudio> that receives a transcript
//                  takes it ONLY from the marked reply (graded[…].transcripts), i.e. the review.
//  T4 PLAYER       a player rendered without a transcript has no "Show transcript" toggle and no
//                  transcript wording (server-rendered with react-dom/server).
//  T5 REVIEW       the marked reply keeps the transcripts (asGraded passes them through), so the
//                  review after Finish can show them.
//  T6 PRACTICE     RR-480 changed this rule: practice items (toRunnerItem) carry NO script either, and
//                  PracticeRunner takes its transcript only from the marked reply (graded?.transcripts).
//  T7 PICKER       the core Writing picker order is 51×15, 52×15, 53×15, 54×15, bank order within a task.
//
// Faults: page-runner · mock-script · live-transcript · eps-live-transcript · player · review · practice · picker

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BANK, CORE_BANK, toMockItem, toRunnerItem, type RunnerItem } from "../../src/lib/items";
import { topikMockSection, epsMockSection } from "../../src/lib/mock-forms";
import { asGraded } from "../../src/lib/topik/graded-response";
import { orderWritingTasks } from "../../src/lib/writing-order";
import { ListeningAudio } from "../../src/components/ListeningAudio";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const src = (p: string) => readFileSync(join(ROOT, p), "utf8");

type Ctx = {
  mockItem: typeof toMockItem;
  practiceItem: typeof toRunnerItem;
  pageSrc: string;
  practiceRunnerSrc: string;
  mockRunnerSrc: string;
  epsRunnerSrc: string;
  renderPlayer: (withTranscript: boolean) => string;
  graded: typeof asGraded;
  order: typeof orderWritingTasks;
};

const realCtx = (): Ctx => ({
  mockItem: toMockItem,
  practiceItem: toRunnerItem,
  pageSrc: src("src/app/mock/[track]/page.tsx"),
  practiceRunnerSrc: src("src/components/PracticeRunner.tsx"),
  mockRunnerSrc: src("src/components/MockRunner.tsx"),
  epsRunnerSrc: src("src/components/EpsMockRunner.tsx"),
  renderPlayer: (t) => renderToStaticMarkup(createElement(ListeningAudio, { url: "/audio/ko/x.mp3", durationSec: 9, transcript: t ? "여자: 테스트 대본" : undefined })),
  graded: asGraded,
  order: orderWritingTasks,
});

type Rule = "T1" | "T2" | "T3" | "T4" | "T5" | "T6" | "T7";
type Finding = { rule: Rule; msg: string };

function check(c: Ctx): Finding[] {
  const f: Finding[] = [];
  const add = (rule: Rule, msg: string) => f.push({ rule, msg });

  // T1 — what the mock pages send to the browser
  const mockBanks: [string, RunnerItem[]][] = [
    ["TOPIK I", ["LISTENING", "READING"].flatMap((s) => topikMockSection("TOPIK_I", s as "LISTENING").map(c.mockItem))],
    ["TOPIK II", ["LISTENING", "READING", "WRITING"].flatMap((s) => topikMockSection("TOPIK_II", s as "LISTENING").map(c.mockItem))],
    ["EPS A", (["READING", "LISTENING"] as const).flatMap((s) => epsMockSection("a", s).map(c.mockItem))],
    ["EPS B", (["READING", "LISTENING"] as const).flatMap((s) => epsMockSection("b", s).map(c.mockItem))],
  ];
  const scripts = BANK.filter((b) => b.section === "LISTENING" && b.payload.audioScript).map((b) => b.payload.audioScript!);
  let listening = 0;
  for (const [name, items] of mockBanks) {
    const json = JSON.stringify(items);
    listening += items.filter((i) => i.section === "LISTENING").length;
    const withScript = items.filter((i) => (i.payload as Record<string, unknown>).audioScript);
    if (withScript.length) add("T1", `${name} mock ships ${withScript.length} listening script(s) to the client, e.g. ${withScript[0].title}`);
    else if (scripts.some((s) => json.includes(s.slice(0, 24)))) add("T1", `${name} mock props contain listening script text`);
  }
  if (listening !== 30 + 50 + 20 + 20) add("T1", `mock listening items ${listening}, expected 120 (TI 30 + TII 50 + EPS 20 + 20)`);

  // T2 — the page uses toMockItem everywhere
  const code = c.pageSrc.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
  if (/\btoRunnerItem\b/.test(code)) add("T2", "the mock page calls toRunnerItem (ships listening scripts)");
  if ((code.match(/\.map\(toMockItem\)/g) ?? []).length < 5) add("T2", "the mock page does not build all 5 sections with toMockItem");

  // T3 — no transcript in the live view; only the review's graded reply supplies one
  for (const [name, s] of [["MockRunner", c.mockRunnerSrc], ["EpsMockRunner", c.epsRunnerSrc]] as const) {
    const players = s.match(/<ListeningAudio\b[^>]*\/>/g) ?? [];
    if (players.length < 2) add("T3", `${name}: expected a live and a review player, found ${players.length}`);
    for (const p of players) {
      const t = p.match(/transcript=\{(.+?)\}(?=\s+\w+=|\s*\/>)/);
      if (t && !/graded\[[^\]]+\]\?\.transcripts\[/.test(t[1])) add("T3", `${name}: a player takes its transcript from ${t[1].trim()} (not the marked reply)`);
    }
    if (/audioScript/.test(s.split("\n").filter((l) => !/^\s*(\/\/|\*|\{\/\*)/.test(l)).join("\n"))) add("T3", `${name} reads payload.audioScript`);
  }

  // T4 — the player without a transcript offers none
  const bare = c.renderPlayer(false);
  if (/transcript/i.test(bare)) add("T4", "a player with no transcript still renders transcript wording or a toggle");
  if (!/Show transcript/.test(c.renderPlayer(true))) add("T4", "a player WITH a transcript lost its toggle (practice/review)");

  // T5 — the review receives the transcripts with the marks
  const g = c.graded({ ok: true, correct: 1, total: 1, percent: 100, marks: [{ itemId: "i1", questionId: "q1", correct: true, correctOptionId: "a" }], transcripts: { i1: "대본" } });
  if (!g || g.transcripts?.i1 !== "대본") add("T5", "the marked reply drops transcripts — the review could not show them");

  // T6 — RR-480: practice ships no script; its player reads the transcript from the marked reply only
  const pl = BANK.filter((b) => b.section === "LISTENING").map(c.practiceItem);
  const shipped = pl.filter((i) => (i.payload as Record<string, unknown>).audioScript).length;
  if (shipped) add("T6", `${shipped} practice listening item(s) ship their transcript before submit`);
  const pPlayers = c.practiceRunnerSrc.match(/<ListeningAudio\b[^>]*\/>/g) ?? [];
  if (!pPlayers.length) add("T6", "PracticeRunner has no listening player");
  for (const pp of pPlayers) {
    const t = pp.match(/transcript=\{(.+?)\}(?=\s+\w+=|\s*\/>)/);
    if (t && !/graded\?\.transcripts\[/.test(t[1])) add("T6", `PracticeRunner's player takes its transcript from ${t[1].trim()} (not the marked reply)`);
  }

  // T7 — picker grouped by task
  const writing = CORE_BANK.filter((b) => b.section === "WRITING").map(toRunnerItem);
  const ordered = c.order(writing);
  const tasks = ordered.map((i) => i.payload.writing!.taskNumber);
  const expected = [51, 52, 53, 54].flatMap((t) => Array(15).fill(t));
  if (tasks.join() !== expected.join()) add("T7", `picker order is ${runs(tasks)}, expected 51×15 52×15 53×15 54×15`);
  for (const t of [51, 52, 53, 54]) {
    const bankOrder = writing.filter((i) => i.payload.writing!.taskNumber === t).map((i) => i.title).join();
    const pickOrder = ordered.filter((i) => i.payload.writing!.taskNumber === t).map((i) => i.title).join();
    if (bankOrder !== pickOrder) add("T7", `Task ${t}: order inside the task differs from bank order`);
  }
  return f;
}

function runs(xs: number[]): string {
  const out: string[] = [];
  for (let i = 0; i < xs.length; ) { let j = i; while (j < xs.length && xs[j] === xs[i]) j++; out.push(`${xs[i]}×${j - i}`); i = j; }
  return out.join(" ");
}

const FAULTS: Record<string, [Rule, (c: Ctx) => Ctx]> = {
  "page-runner": ["T2", (c) => ({ ...c, pageSrc: c.pageSrc.replace(".map(toMockItem)", ".map(toRunnerItem)") })],
  "mock-script": ["T1", (c) => ({ ...c, mockItem: (b) => ({ ...c.mockItem(b), payload: { ...c.mockItem(b).payload, audioScript: b.payload.audioScript } }) as RunnerItem })],
  "live-transcript": ["T3", (c) => ({ ...c, mockRunnerSrc: c.mockRunnerSrc.replace(/<ListeningAudio url=\{it\.payload\.audioUrl\} durationSec/, "<ListeningAudio url={it.payload.audioUrl} transcript={it.payload.audioScript} durationSec") })],
  "eps-live-transcript": ["T3", (c) => ({ ...c, epsRunnerSrc: c.epsRunnerSrc.replace(/<ListeningAudio url=\{it\.payload\.audioUrl\} durationSec/, "<ListeningAudio url={it.payload.audioUrl} transcript={it.payload.audioScript} durationSec") })],
  player: ["T4", (c) => ({ ...c, renderPlayer: (t) => c.renderPlayer(true) + (t ? "" : "") })],
  review: ["T5", (c) => ({ ...c, graded: (v) => { const g = c.graded(v); return g ? { ...g, transcripts: {} } : g; } })],
  practice: ["T6", (c) => ({ ...c, practiceRunnerSrc: c.practiceRunnerSrc.replace("transcript={graded?.transcripts[it.id]}", "transcript={it.payload.audioScript}") })],
  picker: ["T7", (c) => ({ ...c, order: (items) => items.filter((i) => i.payload.writing) as never })],
};

const redArg = process.argv.find((a) => a.startsWith("--red="))?.slice(6);
if (!redArg) {
  const f = check(realCtx());
  if (f.length) {
    for (const x of f) console.error(`✗ ${x.rule} ${x.msg}`);
    process.exit(1);
  }
  console.log("✓ T1 mock props · T2 mock page · T3 live view · T4 player · T5 review · T6 practice · T7 picker — RR-441 gate GREEN");
} else {
  const names = redArg === "all" ? Object.keys(FAULTS) : redArg.split(",");
  let ok = true;
  for (const n of names) {
    const fault = FAULTS[n];
    if (!fault) { console.error(`unknown fault ${n}`); process.exit(2); }
    const [rule, inject] = fault;
    const base = realCtx();
    const injected = inject(base);
    if (n === "page-runner" && injected.pageSrc === base.pageSrc) { console.error(`✗ --red=${n} injection did not apply`); ok = false; continue; }
    if (n.endsWith("live-transcript") && injected.mockRunnerSrc === base.mockRunnerSrc && injected.epsRunnerSrc === base.epsRunnerSrc) { console.error(`✗ --red=${n} injection did not apply`); ok = false; continue; }
    const hits = check(injected).filter((x) => x.rule === rule);
    if (hits.length) console.log(`RED   --red=${n.padEnd(19)} → ${rule} ${hits[0].msg}`);
    else { console.error(`✗ --red=${n} was NOT caught by ${rule}`); ok = false; }
  }
  if (!ok) process.exit(1);
}
