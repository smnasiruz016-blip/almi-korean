// RR-399 A6 · the model registry and its pricing, in the same shape as almi-oet's src/lib/ai/models.ts, so the family has one
// pattern for "what did this AI call cost". AlmiKorean calls two models: Claude Opus 5 for TOPIK II Writing
// feedback, and Claude Sonnet 5.6 for the conversation of the beginners' course (/learn).

export const MODELS = {
  /** TOPIK II Writing assessment. */
  OPUS: "claude-opus-5",
  /** The language teacher's conversation (src/lib/teach/ai.ts), inside its own daily cap. */
  TEACHER: "claude-sonnet-5-6",
} as const;

export type ModelId = (typeof MODELS)[keyof typeof MODELS];

// Per-million-token pricing in dollars. Source: Anthropic pricing (claude-opus-5: $5 input / $25 output per MTok).
// Cache read = 10% of input. Cache write 5-min TTL = 1.25x of input (the grader's system prompt carries cache_control).
export const PRICING_USD_PER_MTOK: Record<
  ModelId,
  { input: number; output: number; cacheRead: number; cacheWrite5m: number }
> = {
  "claude-opus-5": {
    input: 5.0,
    output: 25.0,
    cacheRead: 0.5,
    cacheWrite5m: 6.25,
  },
  // Anthropic's pricing page, read 23 Dec 2026.
  "claude-sonnet-5-6": {
    input: 2.0,
    output: 10.0,
    cacheRead: 0.1,
    cacheWrite5m: 2.5,
  },
};
