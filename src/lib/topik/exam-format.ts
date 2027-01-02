// RR-480 · The OFFICIAL TOPIK facts the app shows, in one client-safe place. Every number here is marked
// OFFICIAL in the frozen spec (C:\Projects\_handoffs\factory\AlmiKorean\TOPIK_official_specs_2026-12.md,
// copied to content/pack2026 sources list): S1 NIIED TOPIK page, S2 Operating Regulation 제204호,
// S3 2026 implementation plan, S4 writing guide, S5 TOPIK Center IBT guide 2025.
//
// NOT here, on purpose (UNCONFIRMED in the spec, §8): how many times the listening audio is played; the
// 100-points-per-section split as an official rule; whether spaces count toward 200–300 / 600–700자;
// Speaking prep/answer seconds per question (the app labels those "AlmiKorean practice format").

export type Sec = "LISTENING" | "READING" | "WRITING";

/** Paper-based test (PBT), section order and minutes (S2 Art. 3). */
export const PBT = {
  TOPIK_I: {
    order: ["LISTENING", "READING"] as Sec[],
    minutes: { LISTENING: 40, READING: 60 } as Partial<Record<Sec, number>>,
    questions: { LISTENING: 30, READING: 40 } as Partial<Record<Sec, number>>,
    totalMinutes: 100,
    totalMax: 200,
  },
  TOPIK_II: {
    order: ["LISTENING", "WRITING", "READING"] as Sec[],
    minutes: { LISTENING: 60, WRITING: 50, READING: 70 } as Partial<Record<Sec, number>>,
    questions: { LISTENING: 50, WRITING: 4, READING: 50 } as Partial<Record<Sec, number>>,
    totalMinutes: 180,
    totalMax: 300,
  },
} as const;

/** The honest one-liners (site copy fix file, from the OFFICIAL facts only). */
export const TIMINGS_LINE = {
  TOPIK_I: "Listening: 30 questions in 40 minutes. Reading: 40 questions in 60 minutes. Total 100 minutes, scored out of 200.",
  TOPIK_II: "Listening: 50 questions in 60 minutes. Writing: 4 tasks (51–54) in 50 minutes. Reading: 50 questions in 70 minutes. Total 180 minutes, scored out of 300.",
} as const;
export const SEPARATE_TESTS_LINE =
  "AlmiKorean's full mocks practise the paper-based TOPIK (PBT). TOPIK IBT (the computer-based test) and the TOPIK Speaking test are separate tests with their own format and scores.";
export const OFFICIAL_LINKS = { topik: "https://www.topik.go.kr", niied: "https://www.niied.go.kr/web/niied/contents/niied_topik" } as const;

/** IBT, the NEW format (S1, S3, S5). */
export const IBT = {
  TOPIK_I: { order: ["LISTENING", "READING"] as Sec[], questions: { LISTENING: 26, READING: 26 } as Partial<Record<Sec, number>>, minutes: { LISTENING: 30, READING: 40 } as Partial<Record<Sec, number>>, totalMinutes: 70, totalMax: 400 },
  TOPIK_II: { order: ["LISTENING", "READING", "WRITING"] as Sec[], questions: { LISTENING: 30, READING: 30, WRITING: 3 } as Partial<Record<Sec, number>>, minutes: { LISTENING: 35, READING: 40, WRITING: 50 } as Partial<Record<Sec, number>>, totalMinutes: 125, totalMax: 600 },
} as const;

/** Speaking (S1, S2): 6 questions, 30 minutes, 0–200; levels by score. */
export const SPEAKING = { questions: 6, minutes: 30, scoreMax: 200 } as const;

/** Official 2027 Korea dates (NIIED, Ministry notice 2026-419 of 6 November 2026; read on 2 January 2027). Overseas dates differ. */
export const DATES_2027 = {
  PBT: ["2027-01-10", "2027-04-11", "2027-05-16", "2027-07-04", "2027-10-17", "2027-11-14"],
  IBT: ["2027-02-20", "2027-03-20", "2027-06-12", "2027-08-28", "2027-10-23", "2027-11-27"],
  SPEAKING: ["2027-03-20", "2027-06-12", "2027-10-23"],
} as const;
/** Official 2026 Korea dates (S3). Overseas dates differ. */
export const DATES_2026 = {
  PBT: ["2026-01-11", "2026-04-12", "2026-05-17", "2026-07-05", "2026-10-18", "2026-11-15"],
  IBT: ["2026-02-28", "2026-03-21", "2026-06-13", "2026-09-12", "2026-10-24", "2026-11-28"],
  SPEAKING: ["2026-03-21", "2026-06-13", "2026-10-24"],
} as const;
