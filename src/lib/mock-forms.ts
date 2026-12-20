// RR-439 · THE MOCK FORMS, in one place. The pages build their mocks from here and the content
// gate (scripts/gates/rr439-content.ts) checks the same functions, so what is tested is what ships.
//
//   TOPIK I  mock : Listening 30 + Reading 40
//   TOPIK II mock : Listening 50 + Writing (Tasks 51, 52, 53, 54 — one each) + Reading 50
//   EPS-TOPIK     : two forms, A and B, each Reading 20 + Listening 20, 50 minutes, 100 points.
//                   Form A takes the odd-numbered items (R01, R03 … / L01, L03 …), form B the even
//                   ones, so the two forms never share an item and both run from the first,
//                   shortest items to the last.
//
// Items are taken in bank order (src/data/items-batch1.json), which is the content pack's order.
import { BANK, PACK_BANK, type BankItem } from "@/lib/items";
import type { TopikTrack, TopikSkill } from "@prisma/client";

export const TOPIK_MOCK_SIZE: Record<"TOPIK_I" | "TOPIK_II", Partial<Record<TopikSkill, number>>> = {
  TOPIK_I: { LISTENING: 30, READING: 40 },
  TOPIK_II: { LISTENING: 50, WRITING: 4, READING: 50 },
};

import { EPS_MOCK, type EpsForm } from "@/lib/eps-mock";
export { EPS_MOCK, EPS_FORMS, isEpsForm, epsPoints, type EpsForm } from "@/lib/eps-mock";

const of = (bank: readonly BankItem[], track: TopikTrack, section: TopikSkill) =>
  bank.filter((i) => i.track === track && i.section === section);

/** The items of one TOPIK mock section, in exam order. */
export function topikMockSection(track: "TOPIK_I" | "TOPIK_II", section: TopikSkill, bank: readonly BankItem[] = BANK): BankItem[] {
  const n = TOPIK_MOCK_SIZE[track][section] ?? 0;
  if (section === "WRITING") {
    // one item per task, the first of each in bank order, in task order 51 → 54
    return [51, 52, 53, 54].flatMap((t) => of(bank, track, "WRITING").find((i) => i.payload.writing?.taskNumber === t) ?? []).slice(0, n);
  }
  return of(bank, track, section).slice(0, n);
}

// ── RR-480: THE 2026 PACK MOCKS ─────────────────────────────────────────────
// 10 TOPIK I mocks (pack ids T1-M1..M3 and TK1-M04..M10) and 10 TOPIK II mocks (T2-M1..M3 and
// TK2-M04..M10). Both prefixes map to one number 1–10. A pack mock is every pack item whose title
// carries that mock id, in pack order (= question-number order). Four pack groups were skipped as
// near-duplicates of live items (scripts/pack2026/build-bank.ts). RR-480 round 3: the two T1-M1 slots
// (L-7, L-11) now hold the replacement items of content/pack2026/KOREAN_TOPIK1_REPLACEMENTS.json, so
// T1-M1 has all 30 listening groups. RR-495: the TK1-M04 slots L-5 (listening) and R-33 (reading) hold
// their replacements too, so every pack mock is complete. The content gate names each one.
export const PACK_MOCK_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
const PACK_MOCK_RE: Record<"TOPIK_I" | "TOPIK_II", RegExp> = {
  TOPIK_I: /^(?:T1-M(\d)|TK1-M(\d\d))-/,
  TOPIK_II: /^(?:T2-M(\d)|TK2-M(\d\d))-/,
};

/** The pack mock number (1–10) a title belongs to, or null (core items, other tracks). */
export function packMockNumber(track: TopikTrack, title: string): number | null {
  if (track !== "TOPIK_I" && track !== "TOPIK_II") return null;
  const m = PACK_MOCK_RE[track].exec(title);
  return m ? Number(m[1] ?? m[2]) : null;
}

/** "m1".."m10" → 1..10, else null. */
export function parsePackForm(v: unknown): number | null {
  const m = typeof v === "string" ? /^m(\d{1,2})$/.exec(v) : null;
  const n = m ? Number(m[1]) : NaN;
  return n >= 1 && n <= 10 ? n : null;
}

/** The items of one section of pack mock n, in exam order. */
export function packMockSection(track: "TOPIK_I" | "TOPIK_II", n: number, section: TopikSkill, bank: readonly BankItem[] = PACK_BANK): BankItem[] {
  return of(bank, track, section).filter((i) => packMockNumber(track, i.title) === n);
}

/** The item number in an EPS title (EPS-R07 → 7, EPS-L12 → 12). */
export function epsNumber(title: string): number {
  const m = /^EPS-[RL](\d+)$/.exec(title);
  return m ? Number(m[1]) : NaN;
}

/** The items of one EPS form's section: odd numbers for form A, even numbers for form B. */
export function epsMockSection(form: EpsForm, section: "READING" | "LISTENING", bank: readonly BankItem[] = BANK): BankItem[] {
  const parity = form === "a" ? 1 : 0;
  return of(bank, "EPS_TOPIK", section)
    .filter((i) => epsNumber(i.title) % 2 === parity)
    .sort((x, y) => epsNumber(x.title) - epsNumber(y.title))
    .slice(0, EPS_MOCK.perSection);
}

// ── RR-480: IBT-FORMAT PRACTICE FORMS ───────────────────────────────────────
// "Practice in the IBT format" (frozen spec §3, the NEW IBT): TOPIK I listening 26 + reading 26 questions;
// TOPIK II listening 30 + reading 30 questions + 3 writing tasks. IBT form n is assembled from pack mock n
// only, so nothing repeats inside a form. Groups are taken evenly across the question numbers (easy → hard)
// until the exact question count is reached. Writing: one sentence-completion task (51) and the two essays
// (53, 54) — the task mix inside the 3 is AlmiKorean's choice (the spec gives only "short sentence
// completion + essay"). These are PBT-style questions on the IBT clock, not the IBT item types.
export const IBT_QUESTIONS = { TOPIK_I: { LISTENING: 26, READING: 26 }, TOPIK_II: { LISTENING: 30, READING: 30, WRITING: 3 } } as const;
export const IBT_WRITING_TASKS = [51, 53, 54] as const;

export function ibtFormSection(track: "TOPIK_I" | "TOPIK_II", n: number, section: TopikSkill, bank: readonly BankItem[] = PACK_BANK): BankItem[] {
  const pool = packMockSection(track, n, section, bank);
  if (section === "WRITING") {
    if (track !== "TOPIK_II") return [];
    return pool.filter((i) => (IBT_WRITING_TASKS as readonly number[]).includes(i.payload.writing?.taskNumber ?? 0));
  }
  const target = (IBT_QUESTIONS[track] as Partial<Record<TopikSkill, number>>)[section] ?? 0;
  const qs = (i: BankItem) => i.payload.questions?.length ?? 0;
  const total = pool.reduce((k, i) => k + qs(i), 0);
  const picked = new Set<BankItem>();
  let have = 0;
  let seen = 0;
  for (const it of pool) {
    seen += qs(it);
    if (have + qs(it) <= Math.round((target * seen) / total)) { picked.add(it); have += qs(it); }
  }
  // rounding can leave the form short: top up in order with groups that still fit
  for (const it of pool) {
    if (have >= target) break;
    if (!picked.has(it) && have + qs(it) <= target) { picked.add(it); have += qs(it); }
  }
  return pool.filter((i) => picked.has(i));
}

/** ?form=ibt1..ibt10 → 1..10, else null. */
export function parseIbtForm(form: string | undefined): number | null {
  const m = /^ibt(\d{1,2})$/.exec(form ?? "");
  const n = m ? Number(m[1]) : NaN;
  return (PACK_MOCK_NUMBERS as readonly number[]).includes(n) ? n : null;
}
