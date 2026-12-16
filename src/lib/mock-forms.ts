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
import { BANK, type BankItem } from "@/lib/items";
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
