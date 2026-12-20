// RR-480 round 2 · WRITING COUNT GATE — characters are counted WITH spaces (owner decision, 20 Dec 2026: the
// 원고지 convention, a space takes a square). The counter, the 200–300 / 600–700자 target and the grid use that
// one count, and the screen labels it "띄어쓰기 포함 … (spaces count)".
//
//   npx tsx scripts/gates/rr480-writing-count.ts            GREEN on the real files
//   npx tsx scripts/gates/rr480-writing-count.ts --red=all  each injected fault (in memory) must turn RED by its own rule
//   npx tsx scripts/gates/rr480-writing-count.ts --red=round1-ui   the real fault: the components as they were at round 1
//
// RULES
//  W1 COUNT   the count used for the band is the with-spaces count: "나는 학교에 간다." = 10 (not 8), a run of
//             spaces counts each space, line breaks are not counted.
//  W2 BAND    a text that is 600 with spaces (but fewer without) is inside 600–700; 599 is "1 more"; 701 is "1 over".
//  W3 GRID    the grid has exactly one square per counted character for every 54 model answer: the squares the
//             grid fills (spaces included, one row per line) equal the count the counter shows.
//  W4 LABELS  the grid, the counter, the composer and the mock header use bandLabel → "띄어쓰기 포함 600–700자
//             (spaces count)"; no "without spaces" count is shown; the grader counts with the same function.
//  W5 MODELS  every TOPIK II 54 model answer in the 2026 pack (high AND mid) is 600–700 with spaces, every 54 high
//             model in the whole bank is 600–700 with spaces, and each sample's shown count equals its with-spaces count.
//             (The 15 older live 54 items' mid/low samples are deliberately short level examples — their notes say
//             "under 600 characters" / "far too short" — so W5 holds them to their shown count only.)
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { BANK, PACK_BANK, type BankItem } from "../../src/lib/items";
import { bandLabel, bandStatus, countForBand, gridRows } from "../../src/lib/topik/char-count";

const ROOT = join(__dirname, "..", "..");
type Rule = "W1" | "W2" | "W3" | "W4" | "W5";
type World = {
  count: (t: string) => number;
  band: (t: string, min: number, max: number) => { count: number; inBand: boolean; message: string };
  grid: (t: string, cols: number) => string[][];
  label: (min: number, max: number) => string;
  sources: Record<string, string>;
  bank: BankItem[];
  pack: BankItem[];
};
const SOURCES = ["src/components/WritingGrid.tsx", "src/components/WritingComposer.tsx", "src/components/MockRunner.tsx", "src/lib/topik/writing-grader.ts"];
const real = (): World => ({
  count: countForBand,
  band: bandStatus,
  grid: gridRows,
  label: bandLabel,
  sources: Object.fromEntries(SOURCES.map((f) => [f, readFileSync(join(ROOT, f), "utf8")])),
  bank: BANK,
  pack: PACK_BANK,
});

const withoutSpaces = (t: string) => Array.from(t.replace(/\s+/g, "")).length;
// "가 가가 가…": every third character a space, never at either end (a trailing space would be trimmed)
const pad = (n: number) => Array.from({ length: n }, (_, i) => (i % 3 === 1 && i !== n - 1 ? " " : "가")).join("");

export function check(w: World, only?: Rule): { rule: Rule; msg: string }[] {
  const f: { rule: Rule; msg: string }[] = [];
  const add = (rule: Rule, msg: string) => f.push({ rule, msg });
  const on = (r: Rule) => !only || only === r;

  if (on("W1")) {
    if (w.count("나는 학교에 간다.") !== 10) add("W1", `"나는 학교에 간다." counts ${w.count("나는 학교에 간다.")}, not 10 with spaces`);
    if (w.count("가  나") !== 4) add("W1", `"가  나" (two spaces) counts ${w.count("가  나")}, not 4`);
    if (w.count("가나\n다라") !== 4) add("W1", `a line break is counted ("가나\\n다라" = ${w.count("가나\n다라")}, not 4)`);
  }
  if (on("W2")) {
    const t600 = pad(600);
    const s = w.band(t600, 600, 700);
    if (!s.inBand) add("W2", `600 with spaces (${withoutSpaces(t600)} without) is outside 600–700: "${s.message}"`);
    if (w.band(pad(599), 600, 700).message !== "1 more") add("W2", `599 with spaces is not "1 more" (${w.band(pad(599), 600, 700).message})`);
    if (w.band(pad(701), 600, 700).message !== "1 over") add("W2", `701 with spaces is not "1 over" (${w.band(pad(701), 600, 700).message})`);
  }
  if (on("W3")) {
    for (const it of w.bank) {
      if (it.payload.writing?.taskNumber !== 54 || it.payload.modelAnswer?.kind !== "samples") continue;
      for (const smp of it.payload.modelAnswer.samples) {
        const squares = w.grid(smp.text.trim(), 20).reduce((n, r) => n + r.length, 0);
        if (squares !== w.count(smp.text)) add("W3", `${it.title} ${smp.band}: the grid fills ${squares} squares but the counter says ${w.count(smp.text)}`);
      }
    }
  }
  if (on("W4")) {
    if (w.label(600, 700) !== "띄어쓰기 포함 600–700자 (spaces count)") add("W4", `the 54 label is "${w.label(600, 700)}"`);
    const grid = w.sources["src/components/WritingGrid.tsx"];
    if (!/bandLabel\(/.test(grid) || !grid.includes("띄어쓰기 포함")) add("W4", "the grid/counter does not show the 띄어쓰기 포함 label");
    if (/without spaces/i.test(grid) || /charsWithoutSpaces/.test(grid)) add("W4", "the grid still shows a without-spaces count");
    if (!/bandLabel\(/.test(w.sources["src/components/WritingComposer.tsx"])) add("W4", "the practice composer's target does not use bandLabel");
    if (!/bandLabel\(wi\.payload\.writing\.charMin/.test(w.sources["src/components/MockRunner.tsx"])) add("W4", "the mock header's target does not use bandLabel");
    if (!/charsWithSpaces\(text\)/.test(w.sources["src/lib/topik/writing-grader.ts"])) add("W4", "the grader does not count with charsWithSpaces");
  }
  if (on("W5")) {
    for (const it of w.bank) {
      if (it.payload.writing?.taskNumber !== 54 || it.payload.modelAnswer?.kind !== "samples") continue;
      const isPack = w.pack.includes(it);
      for (const smp of it.payload.modelAnswer.samples) {
        const n = w.count(smp.text);
        if ((isPack || smp.band === "TOP") && (n < 600 || n > 700)) add("W5", `${it.title} ${smp.band} model is ${n} with spaces, outside 600–700`);
        if (smp.chars !== n) add("W5", `${it.title} ${smp.band} model shows ${smp.chars}자 but counts ${n} with spaces`);
      }
    }
  }
  return f;
}

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const FAULTS: Record<string, [Rule, (w: World) => World]> = {
  // the old rule: count without spaces
  "old-count": ["W1", (w) => ({ ...w, count: withoutSpaces })],
  "old-band": ["W2", (w) => ({ ...w, band: (t, min, max) => { const c = withoutSpaces(t); return { count: c, inBand: c >= min && c <= max, message: c >= min && c <= max ? "within the target" : c < min ? `${min - c} more` : `${c - max} over` }; } })],
  "grid-drops-spaces": ["W3", (w) => ({ ...w, grid: (t, cols) => w.grid(t.replace(/ /g, ""), cols) })],
  "label": ["W4", (w) => ({ ...w, label: (a, b) => `${a}–${b}자` })],
  "models": ["W5", (w) => { const pack = clone(w.pack); const it = pack.find((i) => i.title === "TK2-M04-W54")!; if (it.payload.modelAnswer?.kind === "samples") it.payload.modelAnswer.samples[1].text = it.payload.modelAnswer.samples[1].text.slice(0, 590); return { ...w, pack, bank: [...w.bank.filter((b) => !w.pack.includes(b)), ...pack] }; }],
  // the REAL fault: the four components as they were at round 1 (dddba5f)
  "round1-ui": ["W4", (w) => ({ ...w, sources: Object.fromEntries(SOURCES.map((f) => [f, execFileSync("git", ["show", `dddba5ff499c19347a36fde3c5f1b423f14e45cb:${f}`], { cwd: ROOT, encoding: "utf8", windowsHide: true })])) })],
};

const redArg = process.argv.find((a) => a.startsWith("--red="))?.slice(6);
const world = real();
if (!redArg) {
  const f = check(world);
  if (f.length) { for (const x of f.slice(0, 40)) console.error(`✗ ${x.rule} ${x.msg}`); console.error(`RR-480 writing-count gate RED: ${f.length} finding(s)`); process.exit(1); }
  const n54 = world.bank.filter((i) => i.payload.writing?.taskNumber === 54).length;
  console.log(`✓ W1 count with spaces · W2 band · W3 grid = counter · W4 labels (띄어쓰기 포함) · W5 54 models — RR-480 writing-count gate GREEN (${n54} task-54 items)`);
} else {
  const names = redArg === "all" ? Object.keys(FAULTS).filter((n) => n !== "round1-ui") : redArg.split(",");
  let ok = true;
  for (const n of names) {
    const fault = FAULTS[n];
    if (!fault) { console.error(`unknown fault ${n}`); process.exit(2); }
    const [rule, inject] = fault;
    const hits = check(inject(world), rule);
    if (hits.length) { console.log(`RED   --red=${n.padEnd(17)} → ${rule} ${hits[0].msg}${hits.length > 1 ? ` (+${hits.length - 1} more)` : ""}`); if (process.argv.includes("--why")) for (const h of hits.slice(1, 6)) console.log(`        ${h.msg}`); }
    else { console.error(`✗ --red=${n} was NOT caught by ${rule}`); ok = false; }
  }
  if (!ok) process.exit(1);
  console.log(`all ${names.length} injected fault(s) caught, each by its own rule`);
}
