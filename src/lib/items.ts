// AlmiKorean — app-side item loader (bundled Batch-1 bank). Used for Wave-1 practice before
// the Neon DB is provisioned; the same bank seeds the DB later (Phase-2 seed pipeline).
// Items are bucketed by {track × section}, never by output level (levels are computed by the engine).
import { createHash } from "node:crypto";
import bank from "@/data/items-batch1.json";
// RR-480: the 2026 TOPIK pack (10 TOPIK I + 10 TOPIK II mocks), built by scripts/pack2026/build-bank.ts
// from content/pack2026. Appended AFTER Batch 1, so bank order (and every Batch-1 form) is unchanged.
import pack2026 from "@/data/items-pack2026.json";
import { audioFor } from "@/lib/topik/audio";
import type { TopikTrack, TopikSkill } from "@prisma/client";
import type { ModelAnswer, Explain } from "@/lib/topik/items";
export type { ModelAnswer, Explain };

export type Option = { id: string; text: string; image?: string };
export type Question = { id: string; stem: string; options: Option[]; answer: string; number?: number; explain?: Explain };
export type WritingSpec = { taskNumber: number; prompt: string; charMin?: number; charMax?: number; guidance?: string; markingSplit?: Record<string, number> };
export type Speaker = { role: string; voice: string };
export type ItemPayload = {
  passages?: { id: string; body: string; image?: string }[]; //  READING
  audioScript?: string; //                        LISTENING
  speakers?: Speaker[]; //                         LISTENING
  questions?: Question[]; //                       LISTENING / READING (objective)
  writing?: WritingSpec; //                        WRITING (Tasks 51–54)
  modelAnswer?: ModelAnswer; //                    WRITING (RR-439, pre-written)
  playCount?: number; //                           LISTENING (EPS: 2)
  pauseBetweenPlaysSec?: number; //                LISTENING (EPS: 2)
};
export type BankItem = {
  track: TopikTrack;
  section: TopikSkill;
  taskType: string;
  difficulty: string;
  title: string;
  topicTag?: string;
  guidanceNote?: string;
  payload: ItemPayload;
};

/** The Batch-1 + RR-439 bank (310 items): the default practice sets and the original mocks. */
export const CORE_BANK = bank as unknown as BankItem[];
/** RR-480: the 2026 pack items (served in the 20 pack mocks and as per-mock practice sets). */
export const PACK_BANK = pack2026 as unknown as BankItem[];
export const BANK: BankItem[] = [...CORE_BANK, ...PACK_BANK];

/** Every item of a {track, section} in the whole bank (counts, status). */
export function itemsFor(track: TopikTrack, section: TopikSkill): BankItem[] {
  return BANK.filter((i) => i.track === track && i.section === section);
}

/** The default practice set of a section: the core bank only (the pack sections open per mock). */
export function coreItemsFor(track: TopikTrack, section: TopikSkill): BankItem[] {
  return CORE_BANK.filter((i) => i.track === track && i.section === section);
}

// ── SERVER-SIDE ITEM IDENTITY ───────────────────────────────────────────────
// Marking is server-authoritative: /api/ko/submit re-loads each item by id and marks it
// against the SERVER-held key, so the key never ships in the served payload and nothing
// the browser claims about correctness is trusted. Before this existed the bank went to
// the client with `answer` intact and PracticeRunner scored it in the page.
//
// ── WHY THE HASH IS EXACTLY {track, section, title} ──
// That tuple is the DATABASE'S OWN unique key — KoreanItem @@unique([track, section, title])
// — and the seeder's dedup key. Hashing precisely it means one string identifies the item
// in the bundle AND resolves the KoreanItem row in Neon, so an attempt persists against a
// real foreign key instead of falling into a catch.
//
// It is a clean bijection here without inventing anything: all 92 titles are machine slugs
// matching ^(TI|TII)-(L|R|W)-NN-slug$ and are unique, and build-batch1.mjs already fails the
// build on a duplicate title. Do NOT widen this to include the payload — that would DESYNC
// the id from the row it names (edit a question and the id moves while the row stays). The
// trade, stated: editing a title changes the id AND makes the seed create a new row, which
// is the two moving together rather than apart.

/** Stable, content-derived id — the handle the client posts back. */
export function stableItemId(it: Pick<BankItem, "track" | "section" | "title">): string {
  return createHash("sha256")
    .update(JSON.stringify({ track: it.track, section: it.section, title: it.title }))
    .digest("hex")
    .slice(0, 16);
}

// RR-480: ~1,700 items now, so the id → item lookup is built once instead of hashing the whole bank per call.
let BY_ID: Map<string, BankItem> | null = null;

/** Re-load the full item — INCLUDING its answer key — by its stable id, server-side. */
export function getItemByStableId(id: string): BankItem | undefined {
  BY_ID ??= new Map(BANK.map((it) => [stableItemId(it), it]));
  return BY_ID.get(id);
}

/** The collision check as a PURE function over any item list, so the gate can be shown RED
 *  against a synthetic duplicate without ever editing the authored bank. */
export function findIdCollisions(items: readonly BankItem[]): string[] {
  const seen = new Map<string, string>();
  const out: string[] = [];
  for (const it of items) {
    const id = stableItemId(it);
    const key = `${it.track}|${it.section}|${it.title}`;
    const prior = seen.get(id);
    if (prior) {
      out.push(`"${key}" and "${prior}" both hash to ${id} — the seed would merge them into one row, and grading would key against the wrong item`);
      continue;
    }
    seen.set(id, key);
  }
  return out;
}

/** Build-time guard: no two bank items may share a stable id. */
export function assertNoIdCollisions(): void {
  const collisions = findIdCollisions(BANK);
  if (collisions.length > 0) {
    throw new Error(`stableItemId collision:\n  ${collisions.join("\n  ")}`);
  }
}

// ── WHAT THE BROWSER IS ALLOWED TO SEE ──────────────────────────────────────
// RunnerQuestion is Question WITHOUT `answer`. That omission is the whole point, and the
// TYPE enforces it rather than a habit: a page that tries to pass the bank straight through
// no longer compiles.
//
// The correct option is disclosed only by the reply to a SCORED submission, and only for a
// whole section at once, so there is no per-item reveal to harvest mid-attempt.
//
// `title` IS carried: lib/topik/shuffle.ts seeds the render-order permutation from
// `title:q.id`, and that shuffle stays on the client. It is not a key — it is the item's
// name, and it is already in the URL-free public surface of the product.
export type RunnerOption = { id: string; text: string; image?: string };
export type RunnerQuestion = { id: string; stem: string; options: RunnerOption[]; number?: number };
export type RunnerItem = {
  /** Stable server id (hash of track|section|title) — posted back so the server re-loads
   *  the item and marks against its OWN key. Replaced the answer key that used to ship. */
  id: string;
  track: TopikTrack;
  section: TopikSkill;
  taskType: string;
  difficulty: string;
  title: string;
  topicTag?: string;
  // RR-480: guidanceNote (the coach note) is NOT carried: it can point at the key. It comes back
  // with the marks in the /api/ko/submit reply (graded.coach), after the section is submitted.
  payload: {
    passages?: { id: string; body: string; image?: string }[];
    /** LISTENING: the rendered clip, from the audio manifest. Null until it is uploaded — the
     *  player shows an honest "audio not available yet" state rather than a dead control. */
    audioUrl?: string;
    durationSec?: number;
    // RR-480: the listening SCRIPT is not carried in practice either (RR-441 did the mocks): the
    // transcript, the reasons and the why-wrong lines come back only in the marked reply.
    speakers?: Speaker[];
    /** WRITING (Tasks 51–54) has no key to strip — it is not auto-marked at all. */
    writing?: WritingSpec;
    // RR-480: modelAnswer is not carried; /api/ko/writing and /api/ko/model return it after a submit.
    /** LISTENING (RR-439, EPS): how many times the rendered clip plays the script. */
    playCount?: number;
    questions: RunnerQuestion[];
  };
};

/** RR-441: a MOCK item — no listening transcript before Finish. RR-480: toRunnerItem carries none
 *  either now (nor a coach note, a reason or a model answer), so the two are the same function. */
export function toMockItem(it: BankItem): RunnerItem {
  return toRunnerItem(it);
}

/** Strip an authored item down to what a learner may receive. */
export function toRunnerItem(it: BankItem): RunnerItem {
  const clip = it.section === "LISTENING" ? audioFor(it.title) : null;
  return {
    id: stableItemId(it),
    track: it.track,
    section: it.section,
    taskType: it.taskType,
    difficulty: it.difficulty,
    title: it.title,
    topicTag: it.topicTag,
    payload: {
      passages: it.payload.passages,
      // Derived from the manifest, not stored in the bank — the bank is authored content and
      // a Blob URL is infrastructure. Keeping them apart means re-uploading never rewrites
      // an item, and `npm run build:batch1` cannot clobber the URLs.
      audioUrl: clip?.url,
      durationSec: clip?.durationSec,
      speakers: it.payload.speakers,
      writing: it.payload.writing,
      playCount: it.payload.playCount,
      // `answer` is deliberately not carried over. Do not spread `q` here.
      questions: (it.payload.questions ?? []).map((q) => ({
        id: q.id,
        stem: q.stem,
        number: q.number,
        // explain (reason, why-wrong, evidence) is server-only, like answer.
        options: q.options.map((o) => ({ id: o.id, text: o.text, image: o.image })),
      })),
    },
  };
}

/** Counts per section within a track (used by /practice pickers + /api/status). */
export function trackCounts(track: TopikTrack): Record<TopikSkill, number> {
  return {
    LISTENING: itemsFor(track, "LISTENING").length,
    READING: itemsFor(track, "READING").length,
    WRITING: itemsFor(track, "WRITING").length,
  };
}
