// RR-480 · Convert the 2026 TOPIK content pack (content/pack2026, copied unchanged from the factory) into
// bank items in the app's own shape: src/data/items-pack2026.json. The app serves and marks from the
// bundled bank (src/lib/items.ts BANK = items-batch1.json + this file); the DB rows mirror it for
// attempt history (scripts/seed/rr480-apply.ts, create-only).
//
//   npx tsx scripts/pack2026/build-bank.ts           write src/data/items-pack2026.json + print the plan
//   npx tsx scripts/pack2026/build-bank.ts --check   build in memory and fail if the committed file differs
//
// MAPPING (both id prefixes: T1-M1..M3 + TK1-M04..M10, T2-M1..M3 + TK2-M04..M10)
//  - one pack GROUP (a script or passage with its 1–2 questions) = one bank item; title = the pack's
//    group_id (e.g. T1-M1-L-1, TK2-M06-R-19-20); writing tasks: <mock_id>-W<51..54>.
//  - questions keep the pack item_id, number, stem and options ①–④ (option ids "1".."4"), the key as
//    `answer`, and `explain` = {reason, whyWrong (per wrong option), evidence}. toRunnerItem never
//    copies `answer` or `explain` to the browser: both come back only in the /api/ko/submit reply.
//  - listening: audioScript = the pack transcript (served only after submit), speakers with the
//    exact Edge voice the pack tags; reading: one passage.
//  - writing 51/52: model = first accepted form per blank, the other forms accepted; 53/54: the pack's
//    high and mid models (AlmiKorean estimates) with their notes; the official marking split.
//  - Id clash with a live title → a new title (suffix -p26), listed. Near-duplicate stimulus of a live
//    item (char-bigram Dice ≥ 0.80) → skipped and listed. Nothing in items-batch1.json is changed.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { optionChart, passageChart } from "./charts";
import { sceneSvg } from "./scenes";
import { speakingPictures, speakingPicturePaths } from "./speaking-art";
import { speakingChartSvg } from "./speaking-charts";
import { charsWithSpaces } from "../../src/lib/topik/char-count";
import { join } from "node:path";
import { itemSchema } from "../../src/lib/topik/items";

const ROOT = join(__dirname, "..", "..");
const PACK_DIR = join(ROOT, "content", "pack2026");
const OUT = join(ROOT, "src", "data", "items-pack2026.json");
const IMG_DIR = join(ROOT, "public", "img", "ko");
/** RR-480: the original SVG charts and (round 2) scene drawings, by public path → svg text (written next to the bank). */
export const CHARTS = new Map<string, string>();
// RR-480 round 3 · the speaking pictures (task 2 + task 3) and charts (task 5), written to public/img/ko-speaking/ (its own
// folder: the P5 rule "every file in public/img/ko is used by an option or a passage" stays as it is) and indexed in
// src/data/speaking-art.json, which the speaking page reads.
const SPEAKING_IMG_DIR = join(ROOT, "public", "img", "ko-speaking");
const SPEAKING_ART_OUT = join(ROOT, "src", "data", "speaking-art.json");
type SpeakingPackTask = { task_id: string; task_card: { picture_description?: string; data_description?: string } };
/** the words of one picture: task 2 = the whole description; task 3 = the "Picture N:" part for panel N */
export function pictureWords(desc: string, panel: number, panels: number): string {
  if (panels === 1) return desc.replace(/^One picture\.\s*/, "");
  const parts = desc.split(/Picture (\d):\s*/).slice(1);
  const i = parts.indexOf(String(panel + 1));
  return `Picture ${panel + 1}: ${(parts[i + 1] ?? "").trim()}`;
}
export function buildSpeakingArt(): { files: Map<string, string>; index: Record<string, { pictures?: string[]; chart?: string; chartSize?: [number, number] }> } {
  const pack = JSON.parse(readFileSync(join(PACK_DIR, "KOREAN_pack_SPEAKING.json"), "utf8")) as { sets: { tasks: SpeakingPackTask[] }[] };
  const tasks = new Map(pack.sets.flatMap((st) => st.tasks).map((t) => [t.task_id, t]));
  const index: Record<string, { pictures?: string[]; chart?: string; chartSize?: [number, number] }> = {};
  const files = speakingPictures((id, panel) => pictureWords(tasks.get(id)?.task_card.picture_description ?? "", panel, speakingPicturePaths(id).length));
  for (const [id, t] of tasks) {
    if (t.task_card.picture_description) index[id] = { pictures: speakingPicturePaths(id) };
    const chart = t.task_card.data_description ? speakingChartSvg(id, t.task_card.data_description) : null;
    if (chart) { files.set(`/img/ko-speaking/${id}.svg`, chart); const [, , cw, ch] = (/viewBox="([^"]+)"/.exec(chart)?.[1] ?? "0 0 0 0").split(" ").map(Number); index[id] = { ...index[id], chart: `/img/ko-speaking/${id}.svg`, chartSize: [cw, ch] }; }
  }
  return { files, index };
}

export const PACK_FILES = [
  { track: "TOPIK_I", file: "KOREAN_pack_TOPIK1.json" },
  { track: "TOPIK_I", file: "KOREAN_pack_TOPIK1_M04-M10.json" },
  { track: "TOPIK_II", file: "KOREAN_pack_TOPIK2.json" },
  { track: "TOPIK_II", file: "KOREAN_pack_TOPIK2_M04-M10.json" },
] as const;

type PackOption = { n: number; text: string };
type PackItem = { item_id: string; number: number; type: string; stem: string; options: PackOption[]; key: number; key_reason_en: string; why_wrong_en: Record<string, string>; evidence?: string };
type PackGroup = { group_id: string; items_range: string; passage?: string; transcript?: string; audio?: { turns: { speaker: string; voice: string; text: string }[] }; items: PackItem[] };
type PackWriting = { number: number; prompt: string; points: number; accepted_answers?: Record<string, string[]>; official_marking_split?: Record<string, number>; model_answers?: { level: string; text: string; note_en: string }[]; notes_en?: string[]; required_length_chars?: string };
type PackMock = { mock_id: string; title: string; sections: { section: string; groups?: PackGroup[]; writing_tasks?: PackWriting[] }[] };

const TASKTYPE: Record<string, string> = { R_ORDER: "ORDERING", R_BLANK: "CLOZE", R_GRAMMAR: "CLOZE", R_INSERT: "CLOZE" };
const SPLIT_LABEL: Record<string, string> = { content_task: "content & task", structure: "structure", language_use: "language use" };

function difficulty(track: string, n: number): string {
  if (track === "TOPIK_I") return "FOUNDATION";
  return n <= 20 ? "CORE" : "STRETCH";
}

function optionWithChart(qid: string, id: string, text: string): { id: string; text: string; image?: string } {
  // [그래프] → a chart of its data (charts.ts); [그림] → an original scene drawing (scenes.ts, round 2)
  const svg = optionChart(text) ?? sceneSvg(qid, id, text);
  if (!svg) return { id, text };
  const path = `/img/ko/${qid}-${id}.svg`;
  CHARTS.set(path, svg);
  return { id, text, image: path };
}

function passageWithChart(gid: string, body: string): { id: string; body: string; image?: string } {
  const svg = /^\[.+\]\s*\(연습용 가상 자료\)/.test(body) ? passageChart(body) : null;
  if (!svg) return { id: "p1", body };
  const path = `/img/ko/${gid}.svg`;
  CHARTS.set(path, svg);
  return { id: "p1", body, image: path };
}

function convertGroup(track: string, section: "LISTENING" | "READING", g: PackGroup) {
  const first = g.items[0];
  const speakers = g.audio ? [...new Map(g.audio.turns.map((t) => [t.speaker, { role: t.speaker, voice: t.voice }])).values()] : undefined;
  return {
    track,
    section,
    taskType: TASKTYPE[first.type] ?? "MCQ",
    difficulty: difficulty(track, first.number),
    title: g.group_id,
    topicTag: first.type,
    payload: {
      ...(section === "LISTENING" ? { audioScript: g.transcript, speakers } : { passages: [passageWithChart(g.group_id, g.passage ?? "")] }),
      questions: g.items.map((it) => ({
        id: it.item_id,
        number: it.number,
        stem: it.stem,
        options: it.options.map((o) => optionWithChart(it.item_id, String(o.n), o.text)),
        answer: String(it.key),
        explain: { reason: it.key_reason_en, whyWrong: it.why_wrong_en, ...(it.evidence ? { evidence: it.evidence } : {}) },
      })),
    },
  };
}

function convertWriting(mockId: string, w: PackWriting) {
  const t = w.number;
  const split = w.official_marking_split;
  const guidance =
    t <= 52
      ? `${w.points} points, ${w.points / 2} per blank (official writing guide). One sentence per blank.`
      : `${w.points} points. Official marking split: ${Object.entries(split ?? {}).map(([k, v]) => `${SPLIT_LABEL[k] ?? k} ${v}`).join(" · ")}. Length 띄어쓰기 포함 ${w.required_length_chars?.replace("-", "–")}자 (spaces count, as on 원고지); do not write a title.`;
  const modelAnswer =
    t <= 52
      ? {
          kind: "blanks" as const,
          blanks: Object.entries(w.accepted_answers ?? {}).map(([blank, forms]) => ({ blank, model: forms[0], accepted: forms.slice(1) })),
          note: (w.notes_en ?? []).join(" "),
        }
      : {
          kind: "samples" as const,
          samples: (w.model_answers ?? []).map((m) => ({
            band: m.level === "high" ? ("TOP" as const) : m.level === "mid" ? ("MID" as const) : ("LOW" as const),
            label: m.level === "high" ? "High model · AlmiKorean estimate" : "Mid model · AlmiKorean estimate",
            text: m.text,
            chars: charsWithSpaces(m.text), // round 2: the one count (with spaces, line breaks not counted)
            note: m.note_en,
          })),
          note: (w.notes_en ?? []).join(" "),
        };
  return {
    track: "TOPIK_II",
    section: "WRITING",
    taskType: "WRITING",
    difficulty: t <= 52 ? "CORE" : "STRETCH",
    title: `${mockId}-W${t}`,
    topicTag: `task-${t}`,
    payload: {
      writing: { taskNumber: t, prompt: w.prompt, ...(t === 53 ? { charMin: 200, charMax: 300 } : t === 54 ? { charMin: 600, charMax: 700 } : {}), guidance, ...(split ? { markingSplit: split } : {}) },
      modelAnswer,
    },
  };
}

const GRAMS = new Map<string, Map<string, number>>();
/** char-bigram Dice similarity over Hangul/letters only (speaker labels, spaces, punctuation, digits removed) */
export function similarity(a: string, b: string): number {
  const norm = (s: string) => s.replace(/(남자|여자)\s*[:：]/g, "").replace(/[^\p{L}]/gu, "");
  const grams = (raw: string) => { const hit = GRAMS.get(raw); if (hit) return hit; const s = norm(raw); const m = new Map<string, number>(); for (let i = 0; i < s.length - 1; i++) { const g = s.slice(i, i + 2); m.set(g, (m.get(g) ?? 0) + 1); } GRAMS.set(raw, m); return m; };
  const A = grams(a), B = grams(b);
  let inter = 0, na = 0, nb = 0;
  for (const v of A.values()) na += v;
  for (const v of B.values()) nb += v;
  for (const [g, v] of A) inter += Math.min(v, B.get(g) ?? 0);
  return na + nb === 0 ? 0 : (2 * inter) / (na + nb);
}

type AnyItem = { track: string; section: string; title: string; payload: { audioScript?: string; passages?: { body: string }[]; writing?: { prompt: string } } };
const stimulus = (i: AnyItem) => i.payload.audioScript ?? i.payload.passages?.map((p) => p.body).join("\n") ?? i.payload.writing?.prompt ?? "";

// RR-480 round 3 · KOREAN_TOPIK1_REPLACEMENTS.json (factory, 20 Dec, copied unchanged): original replacement groups for
// pack groups skipped as near-duplicates. A replacement is used ONLY in the slot of a group this build skipped (same
// group_id, same section); it must not itself be a near-duplicate of a live item. A replacement that names a group the
// bank already holds (a live, inserted row) is NOT applied: that would rewrite a live item. It is listed as refused.
export const REPLACEMENTS_FILE = "KOREAN_TOPIK1_REPLACEMENTS.json";
export function replacementGroups(): (PackGroup & { replaces: string })[] {
  const f = join(PACK_DIR, REPLACEMENTS_FILE);
  return (JSON.parse(readFileSync(f, "utf8")) as { groups: (PackGroup & { replaces: string })[] }).groups;
}

export function build() {
  const live = JSON.parse(readFileSync(join(ROOT, "src", "data", "items-batch1.json"), "utf8")) as AnyItem[];
  const liveTitles = new Set(live.map((i) => `${i.track}|${i.section}|${i.title}`));
  const items: ReturnType<typeof convertGroup | typeof convertWriting>[] = [];
  const renamed: string[] = [];
  const skipped: string[] = [];
  const replaced: string[] = [];
  const repl = new Map(replacementGroups().map((g) => [g.group_id, g]));
  const used = new Set<string>();
  const nearLive = (it: AnyItem) => live.find((l) => l.section === it.section && similarity(stimulus(l), stimulus(it)) >= 0.8);
  for (const { track, file } of PACK_FILES) {
    const pack = JSON.parse(readFileSync(join(PACK_DIR, file), "utf8")) as { mocks: PackMock[] };
    for (const m of pack.mocks) {
      for (const s of m.sections) {
        const sec = s.section === "listening" ? "LISTENING" : "READING";
        const conv: { it: ReturnType<typeof convertGroup | typeof convertWriting>; gid?: string }[] =
          s.section === "writing"
            ? (s.writing_tasks ?? []).map((w) => ({ it: convertWriting(m.mock_id, w) }))
            : (s.groups ?? []).map((g) => ({ it: convertGroup(track, sec, g), gid: g.group_id }));
        for (const { it, gid } of conv) {
          if (liveTitles.has(`${it.track}|${it.section}|${it.title}`)) { renamed.push(it.title); it.title = `${it.title}-p26`; }
          const near = nearLive(it as AnyItem);
          if (near) {
            skipped.push(`${it.title} ~ ${near.title}`);
            const r = gid ? repl.get(gid) : undefined;
            if (r && s.section !== "writing") {
              const sub = convertGroup(track, sec, r);
              const near2 = nearLive(sub as AnyItem);
              if (near2) throw new Error(`replacement ${r.group_id} is itself a near-duplicate of ${near2.title}`);
              used.add(r.group_id);
              replaced.push(`${r.group_id} (${r.replaces})`);
              items.push(sub);
            }
            continue;
          }
          items.push(it);
        }
      }
    }
  }
  const refused = [...repl.keys()].filter((id) => !used.has(id)).map((id) => `${id}: not a skipped slot (the bank already holds this group as a live item)`);
  // every item must pass the app's own schema (the same one the DB apply uses)
  for (const it of items) itemSchema.parse(it);
  return { items, renamed, skipped, replaced, refused };
}

if (process.argv[1] && /build-bank\.ts$/.test(process.argv[1].replace(/\\/g, "/"))) {
  const { items, renamed, skipped, replaced, refused } = build();
  const json = JSON.stringify(items, null, 1) + "\n";
  const tally: Record<string, number> = {};
  for (const i of items) tally[`${i.track}/${i.section}`] = (tally[`${i.track}/${i.section}`] ?? 0) + 1;
  const qs = items.reduce((n, i) => n + ((i.payload as { questions?: unknown[] }).questions?.length ?? 0), 0);
  console.log(`pack items: ${items.length} ${JSON.stringify(tally)} · objective questions ${qs}`);
  console.log(`title clashes renamed: ${renamed.length} ${renamed.join(", ")}`);
  console.log(`near-duplicates of a live item skipped: ${skipped.length} ${skipped.join(" | ")}`);
  console.log(`replacements used in a skipped slot: ${replaced.length} ${replaced.join(" | ")}`);
  console.log(`replacements refused: ${refused.length} ${refused.join(" | ")}`);
  if (process.argv.includes("--check")) {
    const now = readFileSync(OUT, "utf8").replace(/\r\n/g, "\n");
    if (now !== json) { console.error("✗ src/data/items-pack2026.json is not the build of content/pack2026"); process.exit(1); }
    for (const [p, svg] of CHARTS) { let on = ""; try { on = readFileSync(join(ROOT, "public", p), "utf8").replace(/\r\n/g, "\n"); } catch { /* missing */ } if (on !== svg) { console.error(`✗ ${p} is not the drawing of its data`); process.exit(1); } }
    const sp = buildSpeakingArt();
    if (readFileSync(SPEAKING_ART_OUT, "utf8").replace(/\r\n/g, "\n") !== JSON.stringify(sp.index, null, 1) + "\n") { console.error("✗ src/data/speaking-art.json is not the build"); process.exit(1); }
    for (const [p, svg] of sp.files) { let on = ""; try { on = readFileSync(join(ROOT, "public", p), "utf8").replace(/\r\n/g, "\n"); } catch { /* missing */ } if (on !== svg) { console.error(`✗ ${p} is not the drawing of its spec`); process.exit(1); } }
    console.log("✓ src/data/items-pack2026.json equals the build of content/pack2026");
    console.log(`✓ ${sp.files.size} speaking pictures and charts equal the build`);
  } else {
    writeFileSync(OUT, json, "utf8");
    mkdirSync(IMG_DIR, { recursive: true });
    for (const [p, svg] of CHARTS) writeFileSync(join(ROOT, "public", p), svg, "utf8");
    console.log(`wrote ${OUT} and ${CHARTS.size} SVG charts in public/img/ko`);
    const sp = buildSpeakingArt();
    mkdirSync(SPEAKING_IMG_DIR, { recursive: true });
    for (const [p, svg] of sp.files) writeFileSync(join(ROOT, "public", p), svg, "utf8");
    writeFileSync(SPEAKING_ART_OUT, JSON.stringify(sp.index, null, 1) + "\n", "utf8");
    console.log(`wrote ${sp.files.size} speaking pictures and charts in public/img/ko-speaking and src/data/speaking-art.json`);
  }
}
