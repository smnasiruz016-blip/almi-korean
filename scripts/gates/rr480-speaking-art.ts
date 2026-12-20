// RR-480 round 3 · SPEAKING ART GATE — the 40 speaking pictures (task 2: one picture, task 3: four pictures) and the
// 20 task-5 charts are drawn in code (scripts/pack2026/speaking-art.ts, speaking-charts.ts) from the pack's own words
// (content/pack2026/KOREAN_pack_SPEAKING.json) and shown on /speaking.
//
//   npx tsx scripts/gates/rr480-speaking-art.ts             GREEN on the real files
//   npx tsx scripts/gates/rr480-speaking-art.ts --red=all   each injected fault (in memory) must turn RED by its own rule
//   npx tsx scripts/gates/rr480-speaking-art.ts --red=master  the real fault: the speaking page as it is on origin/master
//
// RULES
//  A1 SPEC      the recorded spec (scripts/pack2026/speaking-picture-spec.ts) covers exactly the tasks that have a
//               picture_description, with 1 panel for task 2 and 4 for task 3; every phrase in it is found in that
//               picture's own words (task 3: the "Picture N:" part), so the spec is tied to the prompt.
//  A2 PICTURE   each picture file has exactly the spec's elements (data-el ids), draws every spec text and every token of
//               every "quoted" string of its words, and its aria-label is its words.
//  A3 NUMBERS   each chart draws exactly the numbers of its data_description (same set, "1,000" = 1000), and every mark's
//               label (data-label) is written in the description and agrees with its value (data-v).
//  A4 MARKS     bars are drawn from zero in proportion to their values (per block), pie slices are value/total × 360°,
//               line points sit on their chart's linear scale.
//  A5 LEGIBLE   charts are 340 wide (1:1 on the 340 px speaking card of a 430 px phone) with no text under 12; pictures
//               are 240 × 160 with no text under 8 (shown at ≥ 1.4× there).
//  A6 FILES     src/data/speaking-art.json, the files in public/img/ko-speaking and the build of the two drawing scripts are
//               the same set, byte for byte (no orphan, none missing, none stale).
//  A7 PAGE      the speaking page shows them: src/lib/speaking.ts reads speaking-art.json into pictures + chart, and
//               SpeakingRunner renders an <img> for every picture and for the chart (not only words).
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { buildSpeakingArt, pictureWords } from "../pack2026/build-bank";
import { PICTURE_SPEC, type PanelSpec } from "../pack2026/speaking-picture-spec";
import { CHART_W, CHART_MIN_FONT } from "../pack2026/speaking-charts";

const ROOT = join(__dirname, "..", "..");
const DIR = join(ROOT, "public", "img", "ko-speaking");
type Rule = "A1" | "A2" | "A3" | "A4" | "A5" | "A6" | "A7";
type Task = { task_id: string; task_card: { picture_description?: string; data_description?: string } };
type Index = Record<string, { pictures?: string[]; chart?: string; chartSize?: [number, number] }>;
type World = {
  tasks: Task[];
  spec: Record<string, PanelSpec[]>;
  index: Index;
  disk: Map<string, string>; // served path → file text (CRLF → LF)
  built: Map<string, string>;
  sources: Record<string, string>;
};
const SOURCES = ["src/lib/speaking.ts", "src/components/SpeakingRunner.tsx"];
const lf = (s: string) => s.replace(/\r\n/g, "\n");
function real(): World {
  const pack = JSON.parse(readFileSync(join(ROOT, "content", "pack2026", "KOREAN_pack_SPEAKING.json"), "utf8")) as { sets: { tasks: Task[] }[] };
  const disk = new Map<string, string>();
  if (existsSync(DIR)) for (const f of readdirSync(DIR)) disk.set(`/img/ko-speaking/${f}`, lf(readFileSync(join(DIR, f), "utf8")));
  const built = buildSpeakingArt();
  return {
    tasks: pack.sets.flatMap((s) => s.tasks),
    spec: PICTURE_SPEC,
    index: JSON.parse(readFileSync(join(ROOT, "src", "data", "speaking-art.json"), "utf8")) as Index,
    disk,
    built: built.files,
    sources: Object.fromEntries(SOURCES.map((f) => [f, lf(readFileSync(join(ROOT, f), "utf8"))])),
  };
}

const unesc = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const texts = (svg: string) => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => unesc(m[1]));
const fonts = (svg: string) => [...svg.matchAll(/font-size="([\d.]+)"/g)].map((m) => Number(m[1]));
const attr = (tag: string, a: string) => { const m = new RegExp(`${a}="([^"]*)"`).exec(tag); return m ? unesc(m[1]) : undefined; };
const nums = (s: string) => new Set([...s.replace(/(\d),(\d{3})/g, "$1$2").matchAll(/\d+(?:\.\d+)?/g)].map((m) => String(Number(m[0]))));
const norm = (s: string) => s.replace(/\s+/g, " ").trim();
/** the value a label states: "6시간 10분" → 370 (minutes), "32.6세" → 32.6, "48%" → 48 */
function labelValue(label: string): number {
  const hm = /(\d+)시간(?:\s*(\d+)분)?/.exec(label);
  if (hm) return Number(hm[1]) * 60 + Number(hm[2] ?? 0);
  return Number(/\d+(?:\.\d+)?/.exec(label.replace(/,/g, ""))?.[0]);
}

export function check(w: World, only?: Rule): { rule: Rule; msg: string }[] {
  const f: { rule: Rule; msg: string }[] = [];
  const add = (rule: Rule, msg: string) => f.push({ rule, msg });
  const on = (r: Rule) => !only || only === r;
  const pictured = w.tasks.filter((t) => t.task_card.picture_description);
  const charted = w.tasks.filter((t) => t.task_card.data_description);

  if (on("A1")) {
    const want = pictured.map((t) => t.task_id).sort().join(","), have = Object.keys(w.spec).sort().join(",");
    if (want !== have) add("A1", `the spec covers [${have}] but the pictured tasks are [${want}]`);
    for (const t of pictured) {
      const panels = w.spec[t.task_id] ?? [];
      const n = /-T3$/.test(t.task_id) ? 4 : 1;
      if (panels.length !== n) add("A1", `${t.task_id}: ${panels.length} panels in the spec, expected ${n}`);
      panels.forEach((p, i) => {
        const words = pictureWords(t.task_card.picture_description!, i, panels.length).toLowerCase();
        for (const [id, phrase] of Object.entries(p.els)) if (!words.includes(phrase.toLowerCase())) add("A1", `${t.task_id} panel ${i + 1}: element "${id}" phrase "${phrase}" is not in the picture's words`);
        if (Object.keys(p.els).length === 0) add("A1", `${t.task_id} panel ${i + 1}: no elements in the spec`);
      });
    }
  }

  if (on("A2")) for (const t of pictured) {
    const paths = w.index[t.task_id]?.pictures ?? [];
    const panels = w.spec[t.task_id] ?? [];
    if (paths.length !== panels.length) { add("A2", `${t.task_id}: ${paths.length} picture files indexed for ${panels.length} spec panels`); continue; }
    panels.forEach((p, i) => {
      const svg = w.disk.get(paths[i]);
      if (!svg) { add("A2", `${paths[i]} is missing`); return; }
      const words = pictureWords(t.task_card.picture_description!, i, panels.length);
      const els = [...svg.matchAll(/data-el="([^"]+)"/g)].map((m) => m[1]).sort();
      const want = Object.keys(p.els).sort();
      if (els.join(",") !== want.join(",")) add("A2", `${paths[i]}: elements [${els.join(",")}] ≠ spec [${want.join(",")}]`);
      const drawn = texts(svg).join(" ");
      for (const s of p.texts ?? []) if (!drawn.includes(s)) add("A2", `${paths[i]}: spec text "${s}" is not drawn`);
      for (const q of words.matchAll(/"([^"]+)"/g)) for (const tok of q[1].split(/\s+/).map((x) => x.replace(/^[,.:;!?()–-]+|[,.:;!?()–-]+$/g, "")).filter(Boolean))
        if (!drawn.includes(tok)) add("A2", `${paths[i]}: "${tok}" of the quoted "${q[1]}" is not drawn`);
      if (attr(/<svg[^>]*>/.exec(svg)?.[0] ?? "", "aria-label") !== words) add("A2", `${paths[i]}: aria-label is not the picture's words`);
    });
  }

  if (on("A3") || on("A4") || on("A5")) for (const t of charted) {
    const path = w.index[t.task_id]?.chart;
    const svg = path ? w.disk.get(path) : undefined;
    if (!svg) { if (on("A3")) add("A3", `${t.task_id}: no chart file`); continue; }
    const desc = t.task_card.data_description!;
    if (on("A3")) {
      const want = nums(desc), have = nums(texts(svg).join(" "));
      const missing = [...want].filter((n) => !have.has(n)), extra = [...have].filter((n) => !want.has(n));
      if (missing.length) add("A3", `${t.task_id}: numbers of the description not drawn: ${missing.join(", ")}`);
      if (extra.length) add("A3", `${t.task_id}: numbers drawn that the description does not give: ${extra.join(", ")}`);
      for (const tag of svg.match(/<[^>]*data-mark=[^>]*>/g) ?? []) {
        const label = attr(tag, "data-label") ?? "", v = Number(attr(tag, "data-v"));
        if (!norm(desc).replace(/,(\d{3})/g, "$1").includes(norm(label).replace(/,(\d{3})/g, "$1"))) add("A3", `${t.task_id}: mark label "${label}" is not in the description`);
        if (labelValue(label) !== v) add("A3", `${t.task_id}: mark "${label}" carries value ${v}`);
        if (!texts(svg).includes(label)) add("A3", `${t.task_id}: mark "${label}" is not labelled on the chart`);
      }
    }
    if (on("A4")) {
      const bars = [...svg.matchAll(/<rect data-mark="bar"[^>]*>/g)].map((m) => ({ v: Number(attr(m[0], "data-v")), w: Number(attr(m[0], "width")), y: Number(attr(m[0], "y")) }));
      // bars of one block are 38 apart; a gap > 38 starts a new block
      const blocks: typeof bars[] = [];
      bars.forEach((b, i) => { if (i === 0 || b.y - bars[i - 1].y !== 38) blocks.push([]); blocks[blocks.length - 1].push(b); });
      for (const bl of blocks) { const k = bl[0].w / bl[0].v; for (const b of bl) if (Math.abs(b.w - k * b.v) > 0.6) add("A4", `${t.task_id}: bar ${b.v} is ${b.w} long, not in proportion (${(k * b.v).toFixed(1)})`); }
      const slices = [...svg.matchAll(/<path data-mark="slice"[^>]*>/g)].map((m) => ({ v: Number(attr(m[0], "data-v")), deg: Number(attr(m[0], "data-deg")) }));
      const pies: typeof slices[] = [];
      let acc = 0;
      for (const s of slices) { if (acc === 0) pies.push([]); pies[pies.length - 1].push(s); acc += s.deg; if (Math.abs(acc - 360) < 0.5) acc = 0; }
      if (acc !== 0) add("A4", `${t.task_id}: pie slices do not close to 360°`);
      for (const p of pies) { const tot = p.reduce((n, s) => n + s.v, 0); for (const s of p) if (Math.abs(s.deg - (s.v / tot) * 360) > 0.05) add("A4", `${t.task_id}: slice ${s.v} is ${s.deg}°, not ${((s.v / tot) * 360).toFixed(2)}°`); }
      for (const m of svg.matchAll(/<circle data-mark="point"[^>]*>/g)) {
        const g = (a: string) => Number(attr(m[0], a));
        const want = g("data-top") + g("data-h") - ((g("data-v") - g("data-lo")) / (g("data-hi") - g("data-lo"))) * g("data-h");
        if (Math.abs(g("cy") - want) > 0.6) add("A4", `${t.task_id}: point ${g("data-v")} at y ${g("cy")}, not on its scale (${want.toFixed(1)})`);
      }
    }
    if (on("A5")) {
      const vb = (attr(/<svg[^>]*>/.exec(svg)?.[0] ?? "", "viewBox") ?? "").split(" ").map(Number);
      if (vb[2] !== CHART_W) add("A5", `${t.task_id}: chart is ${vb[2]} wide, not ${CHART_W}`);
      const small = fonts(svg).filter((s) => s < CHART_MIN_FONT);
      if (small.length) add("A5", `${t.task_id}: chart text at ${small.join(", ")} (< ${CHART_MIN_FONT})`);
    }
  }
  if (on("A5")) for (const t of pictured) for (const p of w.index[t.task_id]?.pictures ?? []) {
    const svg = w.disk.get(p);
    if (!svg) continue;
    if (!/viewBox="0 0 240 160"/.test(svg)) add("A5", `${p}: not 240 × 160`);
    const small = fonts(svg).filter((s) => s < 8);
    if (small.length) add("A5", `${p}: picture text at ${small.join(", ")} (< 8)`);
  }

  if (on("A6")) {
    const indexed = new Set(Object.values(w.index).flatMap((e) => [...(e.pictures ?? []), ...(e.chart ? [e.chart] : [])]));
    const want = new Set([...pictured.map((t) => t.task_id), ...charted.map((t) => t.task_id)]);
    for (const id of want) if (!w.index[id]) add("A6", `${id} has no entry in src/data/speaking-art.json`);
    for (const p of w.disk.keys()) if (!indexed.has(p)) add("A6", `${p} is an orphan (in public/img/ko-speaking, not in speaking-art.json)`);
    for (const p of indexed) if (!w.disk.has(p)) add("A6", `${p} is indexed but missing`);
    for (const [p, svg] of w.built) if (w.disk.has(p) && w.disk.get(p) !== svg) add("A6", `${p} is stale: not the build of its drawing (run npm run bank:pack2026)`);
    for (const p of indexed) if (!w.built.has(p)) add("A6", `${p} is not produced by the drawing scripts`);
  }

  if (on("A7")) {
    const lib = w.sources["src/lib/speaking.ts"] ?? "", ui = w.sources["src/components/SpeakingRunner.tsx"] ?? "";
    if (!/from "@\/data\/speaking-art\.json"/.test(lib)) add("A7", "src/lib/speaking.ts does not read src/data/speaking-art.json");
    if (!/pictures:\s*ART\[/.test(lib) || !/chart:\s*ART\[/.test(lib)) add("A7", "src/lib/speaking.ts does not pass pictures and chart to the page");
    if (!/task\.pictures\.map\(\(p\) => \([\s\S]{0,200}<img[^>]*src=\{p\.src\}[^>]*alt=\{p\.alt\}/.test(ui)) add("A7", "SpeakingRunner does not render an <img> for every picture");
    if (!/<img[^>]*src=\{task\.chart\.src\}[^>]*alt=\{task\.data/.test(ui)) add("A7", "SpeakingRunner does not render the chart <img>");
    if (/Picture \(described in words\)/.test(ui)) add("A7", "SpeakingRunner still shows the picture only in words");
  }
  return f;
}

// ── faults (in memory): each must turn RED by its own rule ────────────────────
const clone = (w: World): World => ({ ...w, index: JSON.parse(JSON.stringify(w.index)), disk: new Map(w.disk), sources: { ...w.sources }, spec: JSON.parse(JSON.stringify(w.spec)) });
const edit = (w: World, p: string, fn: (s: string) => string) => { const s = w.disk.get(p)!; const t = fn(s); if (t === s) throw new Error(`fault did not change ${p}`); w.disk.set(p, t); };
// `why`: the words the RED message must carry, so a fault is caught by the check it was made for
const FAULTS: Record<string, { rule: Rule; why?: string; apply: (w: World) => void }> = {
  "spec-phrase": { rule: "A1", apply: (w) => { w.spec["SP-S01-T2"][0].els.phone = "holds a tablet"; } },
  "spec-panels": { rule: "A1", apply: (w) => { w.spec["SP-S02-T3"].pop(); } },
  "picture-element": { rule: "A2", apply: (w) => edit(w, "/img/ko-speaking/SP-S01-T2.svg", (s) => s.replace('<g data-el="phone">', "<g>")) },
  "picture-text": { rule: "A2", why: "spec text", apply: (w) => edit(w, "/img/ko-speaking/SP-S04-T2.svg", (s) => s.replace(/(<text[^>]*>[^<]*)3월 15일/, "$13월 16일")) },
  "picture-quoted": { rule: "A2", why: "of the quoted", apply: (w) => edit(w, "/img/ko-speaking/SP-S20-T3-1.svg", (s) => s.replace(/(<text[^>]*>[^<]*)카페에서/, "$1카페로")) },
  "chart-number": { rule: "A3", apply: (w) => edit(w, "/img/ko-speaking/SP-S02-T5.svg", (s) => s.replace(">48%<", ">46%<")) },
  "chart-mark-value": { rule: "A3", apply: (w) => edit(w, "/img/ko-speaking/SP-S12-T5.svg", (s) => s.replace('data-v="52"', 'data-v="25"')) },
  "chart-bar-length": { rule: "A4", apply: (w) => edit(w, "/img/ko-speaking/SP-S13-T5.svg", (s) => s.replace(/(data-mark="bar" data-v="48"[^>]*width=")([\d.]+)/, (_, a, b) => a + (Number(b) + 20))) },
  "chart-slice": { rule: "A4", why: "close to 360", apply: (w) => edit(w, "/img/ko-speaking/SP-S10-T5.svg", (s) => s.replace(/data-v="46" data-label="46%" data-deg="[\d.]+"/, 'data-v="46" data-label="46%" data-deg="180"')) },
  "chart-point": { rule: "A4", apply: (w) => edit(w, "/img/ko-speaking/SP-S01-T5.svg", (s) => s.replace(/(data-mark="point" data-v="27"[^>]*cy=")([\d.]+)/, (_, a, b) => a + (Number(b) - 15))) },
  "chart-small-text": { rule: "A5", apply: (w) => edit(w, "/img/ko-speaking/SP-S03-T5.svg", (s) => s.replace('font-size="12"', 'font-size="10"')) },
  "chart-too-wide": { rule: "A5", apply: (w) => edit(w, "/img/ko-speaking/SP-S03-T5.svg", (s) => s.replace('viewBox="0 0 340 ', 'viewBox="0 0 520 ')) },
  "orphan": { rule: "A6", apply: (w) => { w.disk.set("/img/ko-speaking/SP-S99-T2.svg", "<svg/>"); } },
  "missing": { rule: "A6", apply: (w) => { w.disk.delete("/img/ko-speaking/SP-S07-T3-2.svg"); } },
  "stale": { rule: "A6", apply: (w) => edit(w, "/img/ko-speaking/SP-S09-T2.svg", (s) => s.replace("</svg>", "<circle r=\"1\"/></svg>")) },
  "page-words-only": { rule: "A7", apply: (w) => { w.sources["src/components/SpeakingRunner.tsx"] = w.sources["src/components/SpeakingRunner.tsx"].replace(/<img key=\{p\.src\}/, "<span key={p.src}"); } },
  "lib-no-art": { rule: "A7", apply: (w) => { w.sources["src/lib/speaking.ts"] = w.sources["src/lib/speaking.ts"].replace('import art from "@/data/speaking-art.json";', ""); } },
};

function main() {
  const arg = process.argv.find((a) => a.startsWith("--red="))?.slice(6);
  const w = real();
  if (!arg) {
    const f = check(w);
    for (const x of f) console.error(`FAIL ${x.rule} ${x.msg}`);
    const pics = Object.values(w.index).reduce((n, e) => n + (e.pictures?.length ?? 0), 0), charts = Object.values(w.index).filter((e) => e.chart).length;
    if (f.length) { console.error(`rr480-speaking-art: RED (${f.length})`); process.exit(1); }
    console.log(`rr480-speaking-art: GREEN — ${Object.keys(w.spec).length} pictured tasks (${pics} picture files) match the recorded spec; ${charts} charts match their numbers; page renders them`);
    return;
  }
  if (arg === "master") {
    // the real fault: the page on origin/master shows the pictures and the data only in words
    const m = clone(w);
    for (const f of SOURCES) m.sources[f] = lf(execFileSync("git", ["show", `origin/master:${f}`], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], windowsHide: true }));
    const f = check(m, "A7");
    for (const x of f) console.log(`RED ${x.rule} ${x.msg}`);
    if (!f.length) { console.error("master: NOT caught"); process.exit(1); }
    console.log(`master: caught (${f.length})`);
    process.exit(1);
  }
  const names = arg === "all" ? Object.keys(FAULTS) : [arg];
  let missed = 0;
  for (const name of names) {
    const fault = FAULTS[name];
    if (!fault) throw new Error(`unknown fault ${name}`);
    const m = clone(w);
    fault.apply(m);
    const f = check(m).filter((x) => x.rule === fault.rule && (!fault.why || x.msg.includes(fault.why)));
    if (f.length) console.log(`RED ${name} → ${fault.rule}: ${f[0].msg}`);
    else { console.error(`MISSED ${name} (expected ${fault.rule})`); missed++; }
  }
  if (missed) { console.error(`rr480-speaking-art --red: ${missed} fault(s) not caught`); process.exit(1); }
  console.log(`rr480-speaking-art --red: all ${names.length} fault(s) caught by their own rule`);
}
main();
