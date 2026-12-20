// RR-480 · The spaced-review deck: 1,200 words and 240 grammar patterns from the 2026 pack
// (content/pack2026/KOREAN_pack_VOCAB_GRAMMAR.json, original AlmiKorean writing; every level is an
// AlmiKorean estimate — there is no official TOPIK word list by level). Server-only; served by level.
import pack from "../../content/pack2026/KOREAN_pack_VOCAB_GRAMMAR.json";

type Ex = { ko: string; en: string };
type Vocab = { id: string; level: number; topic: string; korean: string; romanisation: string; english: string; example: Ex };
type Gram = { id: string; level: number; topic: string; pattern: string; romanisation: string; english: string; example: Ex };
export type Card = { id: string; level: number; topic: string; front: string; romanisation: string; back: string; example: Ex };

const P = pack as unknown as { vocabulary: Vocab[]; grammar: Gram[] };
export const DECK_COUNTS = { vocabulary: P.vocabulary.length, grammar: P.grammar.length };

export function deck(kind: "vocabulary" | "grammar", level: number): Card[] {
  if (kind === "vocabulary") {
    return P.vocabulary.filter((v) => v.level === level).map((v) => ({ id: v.id, level: v.level, topic: v.topic, front: v.korean, romanisation: v.romanisation, back: v.english, example: v.example }));
  }
  return P.grammar.filter((g) => g.level === level).map((g) => ({ id: g.id, level: g.level, topic: g.topic, front: g.pattern, romanisation: g.romanisation, back: g.english, example: g.example }));
}
