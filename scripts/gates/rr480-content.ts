// RR-480 CONTENT GATE — on what production serves: the bundled bank (src/lib/items.ts BANK = items-batch1
// + items-pack2026), the 20 pack mocks (src/lib/mock-forms.ts), the clips (src/data/audio-manifest.json +
// public/audio/ko), the charts (public/img/ko), the served item shape (toRunnerItem) and the page sources.
// The pack source (content/pack2026, copied unchanged from the factory) is the reference for keys.
//
//   npx tsx scripts/gates/rr480-content.ts              GREEN on the real files
//   npx tsx scripts/gates/rr480-content.ts --red=all    every injected fault (in memory only), each must turn RED by its own rule
//
// RULES
//  P0 BUILD      src/data/items-pack2026.json and every chart equal the build of content/pack2026 (build-bank.ts).
//  P1 COUNTS     each of the 10 TOPIK I mocks has listening 1–30 and reading 31–70, each of the 10 TOPIK II mocks
//                listening 1–50, writing 51–54 and reading 1–50 — every number exactly once — except the numbers
//                of the groups skipped as near-duplicates of live items, and each skip is re-proved (Dice ≥ 0.80
//                against the named live item).
//  P2 KEYS       4 options; the key is an option and equals the pack's key for that item; the evidence phrase is
//                found verbatim (spaces normalised) in the script or passage.
//  P3 WHY-WRONG  a key reason, and a why-wrong line for exactly the 3 other options.
//  P4 AUDIO      every pack listening item has a clip; the file exists with the recorded size; the clip's voices
//                are exactly the Edge voices the pack tags on its turns (SunHi/InJoon only); no play count is set.
//  P5 IMAGES     every [그래프] option and every reading-10 data box has its SVG, and the SVG carries every number of
//                its source text. Round 2: every [그림] picture option has its original drawing (scenes.ts):
//                /img/ko/<question>-<option>.svg exists, its alt text is the option's own words, the four drawings
//                of one question all differ, and what the learner sees is the drawing ONLY (optionDisplay: no
//                visible words). Every file in public/img/ko is used by an option or a passage, every drawing in
//                scenes.ts is used, and the number of picture options is pinned (160).
//  P6 MODELS     every pack writing task has its model answers: 51/52 a model per blank (㉠ ㉡); 53/54 a high and a
//                mid model, the high one inside 200–300 (53) / 600–700 (54) counted with spaces; round 2: BOTH 54
//                models inside 600–700 with spaces, and each sample's stored count equals the with-spaces count;
//                53/54 carry the official marking split (7·7·16 = 30, 12·12·26 = 50).
//  P7 NO DUPES   titles, stable ids and question ids unique across the whole bank; no two pack stimuli identical.
//  P8 NO CLAIM   no user-facing source line says the listening audio is played once / single-play; no TOPIK item
//                sets a play count.
//  P9 SERVED     what the browser receives (toRunnerItem) for every item carries no answer, reason, why-wrong,
//                evidence, transcript, coach note or model answer.
//  P11 SPEAKING  20 sets × the 6 task types; every prompt, task-4 dialogue and mid/high model has its clip (file present,
//                size as recorded, voices exactly as tagged); what the speaking page serves carries no model answer.
//  P12 IBT       each IBT-format form: TOPIK I 26 + 26 questions; TOPIK II 30 + 30 questions + 3 writing tasks; no
//                item twice inside a form. P13 DECK: 1,200 words and 240 patterns.
//  P10 TIMINGS   the official minutes (TOPIK I 40/60, TOPIK II 60/50/70) and the IBT/Speaking line are what the
//                mock page and the home page show.
import { existsSync, readFileSync, statSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { BANK, CORE_BANK, PACK_BANK, stableItemId, toRunnerItem, type BankItem, type RunnerItem } from "../../src/lib/items";
import { packMockSection, PACK_MOCK_NUMBERS, ibtFormSection, IBT_QUESTIONS, IBT_WRITING_TASKS } from "../../src/lib/mock-forms";
import { speakingSets, speakingSet, speakingModels, speakingAudioNeeds, SPEAKING_CLIPS } from "../../src/lib/speaking";
import { DECK_COUNTS } from "../../src/lib/review-deck";
import { PBT, TIMINGS_LINE, SEPARATE_TESTS_LINE } from "../../src/lib/topik/exam-format";
import { build, similarity, CHARTS, replacementGroups } from "../pack2026/build-bank";
import { SCENE_KEYS } from "../pack2026/scenes";
import { optionDisplay } from "../../src/lib/option-display";
import { charsWithSpaces } from "../../src/lib/topik/char-count";

const ROOT = join(__dirname, "..", "..");
type Clip = { url: string; durationSec: number; voice: string; bytes: number; plays?: number };
type PackItem = { item_id: string; key: number; evidence?: string };
type PackGroup = { group_id: string; audio?: { turns: { voice: string }[]; play_count: unknown }; items: PackItem[]; transcript?: string; passage?: string };

// the near-duplicate skips (build-bank.ts prints the same list); each is re-proved below
// Round 3: T1-M1-L-7 and T1-M1-L-11 are filled by the factory's replacement groups (KOREAN_TOPIK1_REPLACEMENTS.json),
// so their numbers are present again. RR-495: the factory re-pointed its TK1-M04 pair to the real gaps, L-5 (listening,
// L_NEXT) and R-33 (reading, R_TOPIC), so TK1-M04 is whole again too (30 listening + 40 reading).
const SKIPPED: { group: string; live: string; numbers: number[]; replaced?: true }[] = [
  { group: "T1-M1-L-7", live: "EPS-L07", numbers: [7], replaced: true },
  { group: "T1-M1-L-11", live: "TI-L-22-exercise-topic", numbers: [11], replaced: true },
  { group: "TK1-M04-L-5", live: "TI-L-21-birthday-thanks", numbers: [5], replaced: true },
  { group: "TK1-M04-R-33", live: "TI-R-20-topic-days", numbers: [33], replaced: true },
];
const REPLACED_GROUPS = new Set(SKIPPED.filter((s) => s.replaced).map((s) => s.group));
const SCENE_PICTURE_OPTIONS = 160; // [그림] options, each with its original drawing since round 2

// ── the world, read once ─────────────────────────────────────────────────────
const packGroups = new Map<string, PackGroup>();
const packItems = new Map<string, PackItem>();
for (const f of ["KOREAN_pack_TOPIK1.json", "KOREAN_pack_TOPIK1_M04-M10.json", "KOREAN_pack_TOPIK2.json", "KOREAN_pack_TOPIK2_M04-M10.json"]) {
  const pack = JSON.parse(readFileSync(join(ROOT, "content", "pack2026", f), "utf8")) as { mocks: { sections: { groups?: PackGroup[] }[] }[] };
  for (const m of pack.mocks) for (const s of m.sections) for (const g of s.groups ?? []) { packGroups.set(g.group_id, g); for (const i of g.items) packItems.set(i.item_id, i); }
}
// the original skipped groups, kept for the near-duplicate re-proof; the replacement is the reference for keys and voices
const skippedOriginals = new Map([...REPLACED_GROUPS].map((id) => [id, packGroups.get(id)!]));
for (const g of replacementGroups() as unknown as PackGroup[]) if (REPLACED_GROUPS.has(g.group_id)) { packGroups.set(g.group_id, g); for (const i of g.items) packItems.set(i.item_id, i); }
const src = (p: string) => readFileSync(join(ROOT, p), "utf8");
const USER_FACING_DIRS = ["src/app", "src/components", "src/lib"];
function sourceFiles(): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (d: string) => {
    for (const e of readdirSync(join(ROOT, d), { withFileTypes: true })) {
      const p = `${d}/${e.name}`;
      if (e.isDirectory()) walk(p);
      else if (/\.(tsx?|mdx?)$/.test(e.name)) out.set(p, src(p));
    }
  };
  USER_FACING_DIRS.forEach(walk);
  return out;
}

type World = {
  bank: BankItem[];
  pack: BankItem[];
  core: BankItem[];
  manifest: { clips: Record<string, Clip> };
  fileSize: (publicPath: string) => number | null;
  fileText: (publicPath: string) => string;
  sources: Map<string, string>;
  served: (it: BankItem) => RunnerItem;
  pbt: typeof PBT;
  speakingClips: Record<string, { url: string; bytes: number; voice: string }>;
  speakingServed: (id: string) => unknown;
  ibt: typeof ibtFormSection;
  deckCounts: { vocabulary: number; grammar: number };
  built: () => { json: string; charts: Map<string, string> };
  imgFiles: () => string[];
  display: typeof optionDisplay;
  sceneKeys: string[];
};

const realWorld = (): World => ({
  bank: BANK,
  pack: PACK_BANK,
  core: CORE_BANK,
  manifest: JSON.parse(src("src/data/audio-manifest.json")),
  fileSize: (p) => { const f = join(ROOT, "public", p); return existsSync(f) ? statSync(f).size : null; },
  fileText: (p) => { const f = join(ROOT, "public", p); return existsSync(f) ? readFileSync(f, "utf8").replace(/\r\n/g, "\n") : ""; },
  sources: sourceFiles(),
  served: toRunnerItem,
  pbt: PBT,
  speakingClips: SPEAKING_CLIPS,
  speakingServed: (id) => speakingSet(id),
  ibt: ibtFormSection,
  deckCounts: DECK_COUNTS,
  built: () => { const { items } = build(); return { json: JSON.stringify(items, null, 1) + "\n", charts: CHARTS }; },
  imgFiles: () => readdirSync(join(ROOT, "public", "img", "ko")).map((f) => `/img/ko/${f}`),
  display: optionDisplay,
  sceneKeys: SCENE_KEYS,
});

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const chars = (s: string) => Array.from(s.trim().replace(/\r?\n/g, "")).length;
type Rule = "P0" | "P1" | "P2" | "P3" | "P4" | "P5" | "P6" | "P7" | "P8" | "P9" | "P10" | "P11" | "P12" | "P13";

export function check(w: World, only?: Rule): { rule: Rule; msg: string }[] {
  const f: { rule: Rule; msg: string }[] = [];
  const add = (rule: Rule, msg: string) => f.push({ rule, msg });
  const on = (r: Rule) => !only || only === r;

  // P0
  if (on("P0")) {
    const b = w.built();
    if (src("src/data/items-pack2026.json").replace(/\r\n/g, "\n") !== b.json) add("P0", "src/data/items-pack2026.json is not the build of content/pack2026");
    for (const [p, svg] of b.charts) if (w.fileText(p) !== svg) add("P0", `${p} is not the drawing of its data`);
  }

  // P1
  if (on("P1")) {
    const skippedNums = (mockPrefix: string, sec: string) => SKIPPED.filter((s) => !s.replaced && s.group.startsWith(mockPrefix + "-" + sec)).flatMap((s) => s.numbers);
    for (const track of ["TOPIK_I", "TOPIK_II"] as const) {
      for (const n of PACK_MOCK_NUMBERS) {
        const prefix = track === "TOPIK_I" ? (n <= 3 ? `T1-M${n}` : `TK1-M${String(n).padStart(2, "0")}`) : n <= 3 ? `T2-M${n}` : `TK2-M${String(n).padStart(2, "0")}`;
        const ranges: [string, "LISTENING" | "READING" | "WRITING", number, number][] =
          track === "TOPIK_I" ? [["L", "LISTENING", 1, 30], ["R", "READING", 31, 70]] : [["L", "LISTENING", 1, 50], ["W", "WRITING", 51, 54], ["R", "READING", 1, 50]];
        for (const [code, sec, lo, hi] of ranges) {
          const items = packMockSection(track, n, sec, w.pack);
          const got = sec === "WRITING" ? items.map((i) => i.payload.writing?.taskNumber ?? 0) : items.flatMap((i) => (i.payload.questions ?? []).map((q) => q.number ?? 0));
          const skip = skippedNums(prefix, code);
          const want = Array.from({ length: hi - lo + 1 }, (_, k) => lo + k).filter((x) => !skip.includes(x));
          const sorted = [...got].sort((a, b) => a - b);
          if (sorted.join() !== want.join()) add("P1", `${prefix} ${sec}: numbers ${runs(sorted)} ≠ expected ${runs(want)}`);
          if (got.join() !== sorted.join()) add("P1", `${prefix} ${sec}: not in question order`);
        }
      }
    }
    for (const s of SKIPPED) {
      const g = s.replaced ? skippedOriginals.get(s.group) : packGroups.get(s.group);
      const live = w.core.find((i) => i.title === s.live);
      const stim = (x: BankItem) => x.payload.audioScript ?? x.payload.passages?.map((p) => p.body).join("\n") ?? "";
      if (!g || !live) { add("P1", `skip ${s.group} ~ ${s.live}: one side does not exist`); continue; }
      const sim = similarity(stim(live), g.transcript ?? g.passage ?? "");
      if (sim < 0.8) add("P1", `skip ${s.group} is not a near-duplicate of ${s.live} (Dice ${sim.toFixed(2)})`);
      const inBank = w.pack.find((i) => i.title === s.group);
      if (!s.replaced && inBank) add("P1", `skip ${s.group} is in the bank after all`);
      if (s.replaced) {
        // round 3: the slot holds the REPLACEMENT (its script), never the skipped near-duplicate, and it is not a near-duplicate itself
        const r = packGroups.get(s.group)!;
        if (!inBank) add("P1", `replacement ${s.group} is missing from the bank`);
        else if (norm(stim(inBank)) !== norm(r.transcript ?? r.passage ?? "")) add("P1", `${s.group} in the bank is not the replacement script`);
        else if (inBank.section !== (s.group.includes("-R-") ? "READING" : "LISTENING")) add("P1", `replacement ${s.group} is a ${inBank.section} item in a ${s.group.includes("-R-") ? "READING" : "LISTENING"} slot`);
        else for (const l of w.core) if (l.section === inBank.section && similarity(stim(l), stim(inBank)) >= 0.8) add("P1", `replacement ${s.group} is a near-duplicate of ${l.title}`);
      }
    }
  }

  const objective = w.pack.filter((i) => i.section !== "WRITING");
  // P2 + P3
  for (const it of objective) {
    const stim = norm(it.payload.audioScript ?? it.payload.passages?.map((p) => p.body).join(" ") ?? "");
    for (const q of it.payload.questions ?? []) {
      if (on("P2")) {
        if (q.options.length !== 4) add("P2", `${q.id}: ${q.options.length} options`);
        if (!q.options.some((o) => o.id === q.answer)) add("P2", `${q.id}: key ${q.answer} is not an option`);
        const p = packItems.get(q.id);
        if (!p) add("P2", `${q.id}: not in the pack source`);
        else if (String(p.key) !== q.answer) add("P2", `${q.id}: key ${q.answer} ≠ pack key ${p.key}`);
        if (!q.explain?.evidence) add("P2", `${q.id}: no evidence phrase`);
        else if (!stim.includes(norm(q.explain.evidence))) add("P2", `${q.id}: evidence not found verbatim in the script/passage`);
      }
      if (on("P3")) {
        if (!q.explain?.reason?.trim()) add("P3", `${q.id}: no key reason`);
        const wrongIds = q.options.map((o) => o.id).filter((id) => id !== q.answer).sort().join();
        const have = Object.keys(q.explain?.whyWrong ?? {}).filter((k) => q.explain!.whyWrong[k]?.trim()).sort().join();
        if (wrongIds !== have) add("P3", `${q.id}: why-wrong for [${have}] ≠ wrong options [${wrongIds}]`);
      }
    }
  }

  // P4
  if (on("P4")) {
    for (const it of w.pack.filter((i) => i.section === "LISTENING")) {
      const c = w.manifest.clips[it.title];
      if (!c) { add("P4", `${it.title}: no clip`); continue; }
      if (!c.url.startsWith("/audio/ko/")) add("P4", `${it.title}: clip is not a bundled file (${c.url})`);
      else if (w.fileSize(c.url) !== c.bytes) add("P4", `${it.title}: file ${c.url} missing or size ≠ manifest`);
      const tagged = [...new Set((packGroups.get(it.title)?.audio?.turns ?? []).map((t) => t.voice))].sort().join("+");
      if (c.voice !== `edge-tts:${tagged}`) add("P4", `${it.title}: clip voices ${c.voice} ≠ pack-tagged edge-tts:${tagged}`);
      if (!/^edge-tts:(ko-KR-InJoonNeural|ko-KR-SunHiNeural)(\+(ko-KR-InJoonNeural|ko-KR-SunHiNeural))?$/.test(c.voice)) add("P4", `${it.title}: voice ${c.voice} is not a free Edge SunHi/InJoon voice`);
      if ((c.plays ?? 1) !== 1 || it.payload.playCount) add("P4", `${it.title}: a play count is baked in or set`);
    }
  }

  // P5
  if (on("P5")) {
    let scenes = 0;
    const used = new Set<string>();
    for (const it of w.bank) for (const q of it.payload.questions ?? []) for (const o of q.options) if (o.image) used.add(o.image);
    for (const it of w.bank) for (const pa of it.payload.passages ?? []) if (pa.image) used.add(pa.image);
    for (const f of w.imgFiles()) if (!used.has(f)) add("P5", `${f} is not used by any option or passage`);
    const keysUsed = new Set<string>();
    for (const it of w.pack) {
      for (const q of it.payload.questions ?? []) {
        const drawings: string[] = [];
        for (const o of q.options) {
          if (!o.text.startsWith("[그림]")) continue;
          scenes++;
          keysUsed.add(`${q.id}-${o.id}`);
          const words = o.text.replace(/^\[그림\]\s*/, "");
          if (!o.image) { add("P5", `${q.id} option ${o.id}: picture option still described in words (no drawing)`); continue; }
          if (o.image !== `/img/ko/${q.id}-${o.id}.svg`) add("P5", `${q.id} option ${o.id}: drawing path ${o.image}`);
          const svg = w.fileText(o.image);
          if (!svg.startsWith("<svg")) { add("P5", `${q.id} option ${o.id}: ${o.image} missing`); continue; }
          const alt = /aria-label="([^"]*)"/.exec(svg)?.[1]?.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
          if (alt !== words) add("P5", `${q.id} option ${o.id}: drawing alt text ≠ the option's words`);
          const shown = w.display(o);
          if (shown.text !== null || shown.image !== o.image || shown.alt !== words) add("P5", `${q.id} option ${o.id}: the learner sees words, not only the drawing`);
          drawings.push(svg.replace(/aria-label="[^"]*"/, "").replace(/<title>[^<]*<\/title>/, ""));
        }
        if (new Set(drawings).size !== drawings.length) add("P5", `${q.id}: two picture options have the same drawing`);
      }
    }
    for (const k of w.sceneKeys) if (!keysUsed.has(k)) add("P5", `scenes.ts drawing ${k} is used by no option`);
    for (const it of w.pack) {
      for (const q of it.payload.questions ?? []) for (const o of q.options) {
        if (!o.text.startsWith("[그래프]")) continue;
        if (!o.image) { add("P5", `${q.id} option ${o.id}: graph option without its chart`); continue; }
        const svg = w.fileText(o.image);
        if (!svg.startsWith("<svg")) { add("P5", `${q.id} option ${o.id}: ${o.image} missing`); continue; }
        for (const num of o.text.match(/\d[\d,.]*/g) ?? []) if (!svg.includes(num)) add("P5", `${q.id} option ${o.id}: chart lacks "${num}"`);
      }
      if (/-R-10$/.test(it.title)) {
        const p = it.payload.passages?.[0];
        if (!p?.image) { add("P5", `${it.title}: data box without its chart`); continue; }
        const svg = w.fileText(p.image);
        if (!svg.startsWith("<svg")) { add("P5", `${it.title}: ${p.image} missing`); continue; }
        for (const num of p.body.match(/\d[\d,.]*/g) ?? []) if (!svg.includes(num.replace(/,$/, ""))) add("P5", `${it.title}: chart lacks "${num}"`);
      }
    }
    // RR-495 check 10: ANY item (core bank too) whose question reads a graph or table shows a drawing of it
    for (const it of w.bank) {
      const asks = (it.payload.questions ?? []).some((q) => /그래프|도표/.test(q.stem) || q.options.some((o) => /^\[그래프\]/.test(o.text)));
      if (!asks) continue;
      const drawn = (it.payload.passages ?? []).some((p) => p.image) || (it.payload.questions ?? []).every((q) => q.options.every((o) => o.image));
      if (!drawn) { add("P5", `${it.title}: reads a graph but shows it in words only (no chart)`); continue; }
      for (const p of it.payload.passages ?? []) {
        if (!p.image) continue;
        const svg = w.fileText(p.image);
        if (!svg.startsWith("<svg")) { add("P5", `${it.title}: ${p.image} missing`); continue; }
        for (const num of p.body.match(/\d+(?:[.,]\d+)*%/g) ?? []) if (!svg.includes(num)) add("P5", `${it.title}: chart lacks "${num}"`);
      }
    }
    if (scenes !== SCENE_PICTURE_OPTIONS) add("P5", `scene-picture options ${scenes} ≠ pinned ${SCENE_PICTURE_OPTIONS}`);
  }

  // P6
  if (on("P6")) {
    for (const it of w.pack.filter((i) => i.section === "WRITING")) {
      const t = it.payload.writing?.taskNumber ?? 0;
      const m = it.payload.modelAnswer;
      if (!m) { add("P6", `${it.title}: no model answers`); continue; }
      if (t <= 52) {
        if (m.kind !== "blanks" || m.blanks.map((b) => b.blank).join() !== "㉠,㉡" || m.blanks.some((b) => !b.model.trim())) add("P6", `${it.title}: needs a model for ㉠ and ㉡`);
      } else {
        if (m.kind !== "samples") { add("P6", `${it.title}: needs high and mid samples`); continue; }
        const bands = m.samples.map((s) => s.band).join();
        if (bands !== "TOP,MID") add("P6", `${it.title}: samples ${bands} ≠ TOP,MID`);
        const top = m.samples.find((s) => s.band === "TOP");
        const [lo, hi] = t === 53 ? [200, 300] : [600, 700];
        if (top && (chars(top.text) < lo || chars(top.text) > hi)) add("P6", `${it.title}: high model ${chars(top.text)} 자 outside ${lo}–${hi} (with spaces)`);
        for (const smp of m.samples) {
          if (t === 54 && (chars(smp.text) < 600 || chars(smp.text) > 700)) add("P6", `${it.title}: ${smp.band} model ${chars(smp.text)} 자 outside 600–700 (with spaces)`);
          if (smp.chars !== undefined && smp.chars !== charsWithSpaces(smp.text)) add("P6", `${it.title}: ${smp.band} model shows ${smp.chars} 자 but has ${charsWithSpaces(smp.text)} with spaces`);
        }
        const split = it.payload.writing?.markingSplit ?? {};
        const want = t === 53 ? "7,7,16" : "12,12,26";
        if ([split.content_task, split.structure, split.language_use].join() !== want) add("P6", `${it.title}: marking split ≠ official ${want}`);
      }
    }
  }

  // P7
  if (on("P7")) {
    const seen = new Set<string>(), ids = new Set<string>(), qids = new Set<string>();
    for (const it of w.bank) {
      const k = `${it.track}|${it.section}|${it.title}`;
      if (seen.has(k)) add("P7", `duplicate title ${k}`);
      seen.add(k);
      const id = stableItemId(it);
      if (ids.has(id)) add("P7", `duplicate stable id ${id} (${it.title})`);
      ids.add(id);
    }
    for (const it of w.pack) for (const q of it.payload.questions ?? []) { if (qids.has(q.id)) add("P7", `duplicate question id ${q.id}`); qids.add(q.id); }
    const stims = new Map<string, string>();
    for (const it of w.pack) {
      const s = norm(it.payload.audioScript ?? it.payload.passages?.map((p) => p.body).join(" ") ?? it.payload.writing?.prompt ?? "").replace(/(남자|여자):\s*/g, "");
      if (s.length < 12) continue;
      const prior = stims.get(s);
      if (prior) add("P7", `identical stimulus ${it.title} = ${prior}`);
      stims.set(s, it.title);
    }
  }

  // P8
  if (on("P8")) {
    const CLAIM = /played once|plays once|play(?:ed)? only once|played just once|single[- ]play|one[- ]play|heard only once|plays each clip once|한 번만 들려|한 번만 재생/i;
    for (const [file, text] of w.sources) {
      text.split("\n").forEach((line, i) => {
        const t = line.trim();
        if (t.startsWith("//") || t.startsWith("*") || t.startsWith("/*") || t.startsWith("{/*")) return;
        if (CLAIM.test(line)) add("P8", `${file}:${i + 1} states a play count: ${t.slice(0, 90)}`);
      });
    }
    for (const it of w.bank) if (it.track !== "EPS_TOPIK" && it.payload.playCount) add("P8", `${it.title}: TOPIK item sets playCount ${it.payload.playCount}`);
  }

  // P9
  if (on("P9")) {
    const BANNED = ["answer", "explain", "whyWrong", "evidence", "audioScript", "modelAnswer", "guidanceNote"];
    for (const it of w.bank) {
      const json = JSON.stringify(w.served(it));
      for (const k of BANNED) if (json.includes(`"${k}"`)) { add("P9", `${it.title}: served item carries "${k}"`); break; }
    }
  }

  // P10
  if (on("P10")) {
    const m = w.pbt;
    if (`${m.TOPIK_I.minutes.LISTENING},${m.TOPIK_I.minutes.READING}` !== "40,60" || m.TOPIK_I.totalMax !== 200) add("P10", "TOPIK I minutes/total are not the official 40/60, /200");
    if (`${m.TOPIK_II.minutes.LISTENING},${m.TOPIK_II.minutes.WRITING},${m.TOPIK_II.minutes.READING}` !== "60,50,70" || m.TOPIK_II.totalMax !== 300) add("P10", "TOPIK II minutes/total are not the official 60/50/70, /300");
    if (m.TOPIK_II.order.join() !== "LISTENING,WRITING,READING") add("P10", "TOPIK II order is not Listening → Writing → Reading");
    if (!TIMINGS_LINE.TOPIK_I.includes("40 minutes") || !TIMINGS_LINE.TOPIK_II.includes("70 minutes")) add("P10", "the timings line lost the official minutes");
    const page = w.sources.get("src/app/mock/[track]/page.tsx") ?? "";
    const home = w.sources.get("src/app/page.tsx") ?? "";
    for (const [name, s] of [["mock page", page], ["home page", home]] as const) {
      if (!/TIMINGS_LINE/.test(s)) add("P10", `${name} does not show the official timings`);
      if (!/SEPARATE_TESTS_LINE/.test(s)) add("P10", `${name} does not say IBT and Speaking are separate tests`);
    }
    if (!/IBT/.test(SEPARATE_TESTS_LINE) || !/Speaking/.test(SEPARATE_TESTS_LINE)) add("P10", "the separate-tests line lost IBT or Speaking");
  }
  // P11
  if (on("P11")) {
    const sets = speakingSets();
    if (sets.length !== 20) add("P11", `${sets.length} speaking sets ≠ 20`);
    for (const s of sets) {
      const served = w.speakingServed(s.id) as { tasks: { id: string; number: number }[] } | null;
      if (!served || served.tasks.map((t) => t.number).join() !== "1,2,3,4,5,6") { add("P11", `${s.id}: tasks are not the 6 task types in order`); continue; }
      const json = JSON.stringify(served);
      for (const t of served.tasks) {
        const m = speakingModels(t.id);
        if (!m?.mid.text || !m.high.text) add("P11", `${t.id}: missing a model answer`);
        else if (json.includes(m.mid.text.slice(0, 30)) || json.includes(m.high.text.slice(0, 30))) add("P11", `${t.id}: the speaking page serves a model answer before the attempt`);
      }
    }
    for (const need of speakingAudioNeeds()) {
      const c = w.speakingClips[need.clip];
      if (!c) { add("P11", `${need.clip}: no clip`); continue; }
      if (w.fileSize(c.url) !== c.bytes) add("P11", `${need.clip}: file ${c.url} missing or size ≠ manifest`);
      if (c.voice !== `edge-tts:${need.voices.join("+")}`) add("P11", `${need.clip}: voice ${c.voice} ≠ tagged edge-tts:${need.voices.join("+")}`);
    }
  }

  // P12
  if (on("P12")) {
    for (const track of ["TOPIK_I", "TOPIK_II"] as const) {
      for (const n of PACK_MOCK_NUMBERS) {
        const ids = new Set<string>();
        for (const sec of ["LISTENING", "READING", "WRITING"] as const) {
          const items = w.ibt(track, n, sec, w.pack);
          const want = (IBT_QUESTIONS[track] as Partial<Record<string, number>>)[sec] ?? 0;
          const got = sec === "WRITING" ? items.length : items.reduce((k, i) => k + (i.payload.questions?.length ?? 0), 0);
          if (got !== want) add("P12", `IBT ${track} form ${n} ${sec}: ${got} ≠ ${want}`);
          if (sec === "WRITING" && track === "TOPIK_II" && items.map((i) => i.payload.writing?.taskNumber).join() !== IBT_WRITING_TASKS.join()) add("P12", `IBT ${track} form ${n}: writing tasks are not ${IBT_WRITING_TASKS.join(", ")}`);
          for (const i of items) { if (ids.has(i.title)) add("P12", `IBT ${track} form ${n}: ${i.title} twice`); ids.add(i.title); }
        }
      }
    }
  }

  // P13
  if (on("P13") && (w.deckCounts.vocabulary !== 1200 || w.deckCounts.grammar !== 240)) add("P13", `review deck ${w.deckCounts.vocabulary} words / ${w.deckCounts.grammar} patterns ≠ 1,200 / 240`);
  return f;
}

function runs(xs: number[]): string {
  if (!xs.length) return "∅";
  const out: string[] = [];
  for (let i = 0; i < xs.length; ) { let j = i; while (j + 1 < xs.length && xs[j + 1] === xs[j] + 1) j++; out.push(i === j ? `${xs[i]}` : `${xs[i]}–${xs[j]}`); i = j + 1; }
  return out.join(",");
}

// ── injected faults (in memory only) ─────────────────────────────────────────
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const withPack = (w: World, fn: (pack: BankItem[]) => void): World => { const pack = clone(w.pack); fn(pack); return { ...w, pack, bank: [...w.core, ...pack] }; };
const q0 = (pack: BankItem[], title: string) => pack.find((i) => i.title === title)!.payload.questions![0];
const FAULTS: Record<string, [Rule, (w: World) => World]> = {
  build: ["P0", (w) => ({ ...w, built: () => { const b = w.built(); return { ...b, json: b.json.replace("T1-M1-L-1", "T1-M1-L-1x") }; } })],
  count: ["P1", (w) => withPack(w, (p) => { p.splice(p.findIndex((i) => i.title === "TK2-M05-R-1"), 1); })],
  // round 3: the replacement slot holds the old near-duplicate script, or the replacement is missing
  "replacement-old": ["P1", (w) => withPack(w, (p) => { p.find((i) => i.title === "T1-M1-L-7")!.payload.audioScript = skippedOriginals.get("T1-M1-L-7")!.transcript; })],
  // the REAL fault for round 3: the bank as merged in #19 (origin/master), where T1-M1 Q7/Q11 are gaps (run by name)
  "master-bank": ["P1", (w) => { const pack = JSON.parse(execFileSync("git", ["show", "origin/master:src/data/items-pack2026.json"], { cwd: ROOT, encoding: "utf8", windowsHide: true, maxBuffer: 64 * 1024 * 1024 })) as BankItem[]; return { ...w, pack, bank: [...w.core, ...pack] }; }],
  "replacement-missing": ["P1", (w) => withPack(w, (p) => { p.splice(p.findIndex((i) => i.title === "T1-M1-L-11"), 1); })],
  // RR-495: the TK1-M04 reading gap comes back, or the reading slot R-33 is filled by a listening item
  "r33-missing": ["P1", (w) => withPack(w, (p) => { p.splice(p.findIndex((i) => i.title === "TK1-M04-R-33"), 1); })],
  "r33-listening": ["P1", (w) => withPack(w, (p) => { p.find((i) => i.title === "TK1-M04-R-33")!.section = "LISTENING"; })],
  key: ["P2", (w) => withPack(w, (p) => { const q = q0(p, "TK1-M07-R-45"); q.answer = q.answer === "1" ? "2" : "1"; })],
  evidence: ["P2", (w) => withPack(w, (p) => { q0(p, "T2-M2-R-12").explain!.evidence = "이 문장은 지문에 없습니다"; })],
  whywrong: ["P3", (w) => withPack(w, (p) => { const q = q0(p, "TK2-M09-L-20"); delete q.explain!.whyWrong[Object.keys(q.explain!.whyWrong)[0]]; })],
  audio: ["P4", (w) => { const m = clone(w.manifest); delete m.clips["TK1-M08-L-3"]; return { ...w, manifest: m }; }],
  voice: ["P4", (w) => { const m = clone(w.manifest); m.clips["T2-M1-L-1"].voice = "edge-tts:ko-KR-HyunsuMultilingualNeural"; return { ...w, manifest: m }; }],
  image: ["P5", (w) => withPack(w, (p) => { delete q0(p, "TK2-M07-L-3").options[0].image; })],
  "scene-missing": ["P5", (w) => withPack(w, (p) => { delete q0(p, "TK1-M06-L-16").options[2].image; })],
  "scene-orphan": ["P5", (w) => ({ ...w, imgFiles: () => [...w.imgFiles(), "/img/ko/T1-M1-L15-9.svg"] })],
  "scene-same": ["P5", (w) => ({ ...w, fileText: (x) => (x.endsWith("TK2-M08-L02-2.svg") ? w.fileText("/img/ko/TK2-M08-L02-1.svg").replace(/aria-label="[^"]*"/, 'aria-label="여자가 텐트 기둥을 잡고 있고, 남자가 망치로 줄을 고정하고 있다."') : w.fileText(x)) })],
  "scene-words": ["P5", (w) => ({ ...w, display: (o) => ({ ...w.display(o), text: o.text }) })],
  "scene-alt": ["P5", (w) => ({ ...w, fileText: (x) => (x.endsWith("T2-M3-L01-3.svg") ? w.fileText(x).replace("일행", "가족") : w.fileText(x)) })],
  "scene-unused": ["P5", (w) => ({ ...w, sceneKeys: [...w.sceneKeys, "T1-M1-L15-5"] })],
  "model54-length": ["P6", (w) => withPack(w, (p) => { const m = p.find((i) => i.title === "TK2-M07-W54")!.payload.modelAnswer!; if (m.kind === "samples") m.samples[1].text = m.samples[1].text.replace(/ /g, ""); })],
  "model-count-shown": ["P6", (w) => withPack(w, (p) => { const m = p.find((i) => i.title === "T2-M1-W54")!.payload.modelAnswer!; if (m.kind === "samples") m.samples[0].chars = Array.from(m.samples[0].text).length; })],
  // the REAL fault for pictures: the bank as it was at round 1 (dddba5f), every [그림] option words only
  "round1-bank": ["P5", (w) => { const old = JSON.parse(execFileSync("git", ["show", "dddba5ff499c19347a36fde3c5f1b423f14e45cb:src/data/items-pack2026.json"], { cwd: ROOT, encoding: "utf8", windowsHide: true, maxBuffer: 64 * 1024 * 1024 })) as BankItem[]; const pack = w.pack.map((it) => { const o = old.find((x) => x.title === it.title); return o ? { ...it, payload: { ...it.payload, questions: o.payload.questions } } as BankItem : it; }); return { ...w, pack, bank: [...w.core, ...pack] }; }],
  // RR-495: the core-bank chart item shown as words only (as on origin/master), or its chart loses a figure
  "core-chart": ["P5", (w) => { const core = clone(w.core); delete core.find((i) => i.title === "TII-R-23-chart-leisure")!.payload.passages![0].image; return { ...w, core, bank: [...core, ...w.pack] }; }],
  "core-chart-data": ["P5", (w) => ({ ...w, fileText: (x) => (x.endsWith("TII-R-23-chart-leisure.svg") ? w.fileText(x).replace("28%", "38%") : w.fileText(x)) })],
  "chart-data": ["P5", (w) => ({ ...w, fileText: (x) => (x.endsWith("TK2-M08-R-10.svg") ? w.fileText(x).replace("7,800", "7,000") : w.fileText(x)) })],
  model: ["P6", (w) => withPack(w, (p) => { const m = p.find((i) => i.title === "TK2-M06-W54")!.payload.modelAnswer!; if (m.kind === "samples") m.samples.pop(); })],
  "model-length": ["P6", (w) => withPack(w, (p) => { const m = p.find((i) => i.title === "T2-M3-W53")!.payload.modelAnswer!; if (m.kind === "samples") m.samples[0].text = m.samples[0].text.slice(0, 150); })],
  duplicate: ["P7", (w) => withPack(w, (p) => { const a = p.find((i) => i.title === "TK2-M04-R-38")!, b = p.find((i) => i.title === "TK2-M05-R-38")!; b.payload.passages = clone(a.payload.passages); })],
  "played-once": ["P8", (w) => { const s = new Map(w.sources); s.set("src/app/page.tsx", (s.get("src/app/page.tsx") ?? "") + '\n<p>Listening audio is played once, like the real test.</p>'); return { ...w, sources: s }; }],
  // the REAL fault: the home page and the listening player as they are on origin/master (before RR-480)
  "master-copy": ["P8", (w) => { const s = new Map(w.sources); for (const f of ["src/app/page.tsx", "src/components/ListeningAudio.tsx"]) s.set(f, execFileSync("git", ["show", `origin/master:${f}`], { cwd: ROOT, encoding: "utf8", windowsHide: true })); return { ...w, sources: s }; }],
  leak: ["P9", (w) => ({ ...w, served: (it) => { const r = w.served(it); return { ...r, payload: { ...r.payload, questions: r.payload.questions.map((q, i) => ({ ...q, explain: it.payload.questions?.[i]?.explain })) } } as RunnerItem; } })],
  "speaking-audio": ["P11", (w) => { const c = { ...w.speakingClips }; delete c["SP-S07-T4-dialogue"]; return { ...w, speakingClips: c }; }],
  "speaking-leak": ["P11", (w) => ({ ...w, speakingServed: (id) => ({ ...(w.speakingServed(id) as object), leak: speakingModels(`${id}-T3`)?.high.text }) })],
  "ibt-repeat": ["P12", (w) => ({ ...w, ibt: (t, n, sec, b) => { const r = w.ibt(t, n, sec, b); return sec === "READING" && n === 4 && t === "TOPIK_II" ? [...r.slice(0, -1), r[0]] : r; } })],
  deck: ["P13", (w) => ({ ...w, deckCounts: { ...w.deckCounts, grammar: 239 } })],
  timings: ["P10", (w) => ({ ...w, pbt: { ...w.pbt, TOPIK_I: { ...w.pbt.TOPIK_I, minutes: { LISTENING: 30, READING: 60 } } } as typeof PBT })],
};

const redArg = process.argv.find((a) => a.startsWith("--red="))?.slice(6);
const world = realWorld();
if (!redArg) {
  const f = check(world);
  if (f.length) { for (const x of f.slice(0, 60)) console.error(`✗ ${x.rule} ${x.msg}`); console.error(`RR-480 content gate RED: ${f.length} finding(s)`); process.exit(1); }
  const qs = PACK_BANK.reduce((n, i) => n + (i.payload.questions?.length ?? 0), 0);
  console.log(`✓ P0 build · P1 counts (20 mocks) · P2 keys+evidence · P3 why-wrong · P4 audio · P5 images (${SCENE_PICTURE_OPTIONS} picture options drawn) · P6 models · P7 no dupes · P8 no play-count claim · P9 served surface · P10 timings · P11 speaking · P12 IBT forms · P13 deck — RR-480 gate GREEN (${PACK_BANK.length} pack items, ${qs} questions, bank ${BANK.length})`);
} else {
  // master-copy needs origin/master in the local git history, so it is run by name (a manual proof), not in "all"
  const names = redArg === "all" ? Object.keys(FAULTS).filter((n) => n !== "master-copy" && n !== "round1-bank" && n !== "master-bank") : redArg.split(",");
  let ok = true;
  for (const n of names) {
    const fault = FAULTS[n];
    if (!fault) { console.error(`unknown fault ${n}`); process.exit(2); }
    const [rule, inject] = fault;
    const hits = check(inject(world), rule);
    if (hits.length) {
      console.log(`RED   --red=${n.padEnd(17)} → ${rule} ${hits[0].msg}${hits.length > 1 ? ` (+${hits.length - 1} more)` : ""}`);
      if (process.argv.includes("--why")) { const kinds = new Map<string, number>(); for (const h of hits) { const k = h.msg.replace(/\/img\/ko\/\S+\.svg/g, "<svg>").replace(/^[A-Z0-9]+-[A-Z0-9-]+/, "<id>").replace(/\d+/g, "#"); kinds.set(k, (kinds.get(k) ?? 0) + 1); } for (const [k, c] of kinds) console.log(`        ${c}× ${k}`); }
    }
    else { console.error(`✗ --red=${n} was NOT caught by ${rule}`); ok = false; }
  }
  if (!ok) process.exit(1);
  console.log(`all ${names.length} injected fault(s) caught, each by its own rule`);
}
