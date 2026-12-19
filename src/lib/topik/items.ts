// AlmiKorean — item-bank types + Zod schema. Shared by the builder and validate-seed (Phase 2).
// Buckets = {track × section}. Listening/Reading are objective (questions); Writing (TOPIK II)
// is constructed-response (Tasks 51–54) with an official character band on 53/54. Hangul throughout,
// NO romanization in items, NO furigana rule (Korean is one script — specs §7).
import { z } from "zod";

// RR-439: EPS_TOPIK added (Reading + Listening only).
export const TOPIK_TRACKS = ["TOPIK_I", "TOPIK_II", "EPS_TOPIK"] as const;
export const TOPIK_SKILLS = ["LISTENING", "READING", "WRITING"] as const;
export const TOPIK_TASK_TYPES = ["MCQ", "MATCHING", "ORDERING", "CLOZE", "WRITING"] as const;
export const TOPIK_DIFFICULTIES = ["FOUNDATION", "CORE", "STRETCH"] as const;

// Character bands for the essay-style Writing tasks (specs §6). 51/52 are short completion (no band).
export const WRITING_CHAR_BANDS: Record<number, { min: number; max: number }> = {
  53: { min: 200, max: 300 },
  54: { min: 600, max: 700 },
};

// RR-480: image = an original SVG drawn from the option's [그래프] data (public/img/ko), shown with the text.
const optionSchema = z.object({ id: z.string().min(1), text: z.string().min(1), image: z.string().optional() });

// RR-480: why the key is right and each other option wrong, and the evidence phrase. SERVER-ONLY:
// toRunnerItem never copies it; it comes back in the /api/ko/submit reply, after marking.
export const explainSchema = z.object({ reason: z.string().min(1), whyWrong: z.record(z.string(), z.string().min(1)), evidence: z.string().optional() });
export type Explain = z.infer<typeof explainSchema>;

const questionSchema = z.object({
  id: z.string().min(1),
  stem: z.string().min(1),
  options: z.array(optionSchema).min(2),
  answer: z.string().min(1), // must equal one option id — enforced in refine below
  number: z.number().int().positive().optional(), // RR-480: the paper question number
  explain: explainSchema.optional(), //               RR-480: returned after submit only
});

// RR-480: image = an original SVG chart drawn from the passage's own (invented, labelled) data.
const passageSchema = z.object({ id: z.string().min(1), body: z.string().min(1), image: z.string().optional() });
const speakerSchema = z.object({ role: z.string().min(1), voice: z.string().min(1) });

// RR-439 model answers. Tasks 51/52: a model per blank plus other accepted answers and a marking
// note. Tasks 53/54: three band samples (top / mid / low) with character counts and a note.
const blankAnswerSchema = z.object({ blank: z.string().min(1), model: z.string().min(1), accepted: z.array(z.string()) });
const bandSampleSchema = z.object({
  band: z.enum(["TOP", "MID", "LOW"]),
  label: z.string().min(1),
  text: z.string().min(1),
  chars: z.number().int().nonnegative(),
  note: z.string().optional(), // RR-480: why this sample sits in its band (AlmiKorean estimate)
});
export const modelAnswerSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("blanks"), blanks: z.array(blankAnswerSchema).min(1), note: z.string() }),
  z.object({ kind: z.literal("samples"), samples: z.array(bandSampleSchema).min(2).max(3), note: z.string() }),
]);
export type ModelAnswer = z.infer<typeof modelAnswerSchema>;

const writingSchema = z.object({
  taskNumber: z.number().int().min(51).max(54), // TOPIK II Writing Tasks 51–54
  prompt: z.string().min(1),
  charMin: z.number().int().positive().optional(),
  charMax: z.number().int().positive().optional(),
  guidance: z.string().optional(),
  // RR-480: the official marking split for 53/54 (S4): content_task · structure · language_use
  markingSplit: z.record(z.string(), z.number()).optional(),
});

// payload shape is section-dependent; validated structurally then cross-checked in refine.
const payloadSchema = z.object({
  passages: z.array(passageSchema).optional(), //  READING
  audioScript: z.string().optional(), //           LISTENING
  speakers: z.array(speakerSchema).optional(), //  LISTENING
  questions: z.array(questionSchema).optional(), // LISTENING / READING
  writing: writingSchema.optional(), //            WRITING
  // RR-439: pre-written model answers (shown after a learner submits; never generated live).
  modelAnswer: modelAnswerSchema.optional(), //    WRITING
  // RR-439: EPS listening clips are rendered to play twice with a pause between.
  playCount: z.number().int().min(1).max(3).optional(), //          LISTENING (EPS)
  pauseBetweenPlaysSec: z.number().min(0).max(10).optional(), //   LISTENING (EPS)
});

export const itemSchema = z
  .object({
    track: z.enum(TOPIK_TRACKS),
    section: z.enum(TOPIK_SKILLS),
    taskType: z.enum(TOPIK_TASK_TYPES),
    difficulty: z.enum(TOPIK_DIFFICULTIES),
    title: z.string().min(3),
    prompt: z.string().optional(),
    topicTag: z.string().optional(),
    guidanceNote: z.string().optional(),
    payload: payloadSchema,
  })
  .superRefine((item, ctx) => {
    const issue = (message: string, path: (string | number)[]) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, message, path });

    // Writing exists only in TOPIK II.
    if (item.section === "WRITING" && item.track !== "TOPIK_II") {
      issue("WRITING items belong to TOPIK_II only", ["track"]);
    }

    if (item.section === "LISTENING" || item.section === "READING") {
      // Objective sections must carry valid questions.
      if (!item.payload.questions || item.payload.questions.length === 0) {
        issue(`${item.section} item needs payload.questions`, ["payload", "questions"]);
      }
      item.payload.questions?.forEach((q, i) => {
        if (!q.options.some((o) => o.id === q.answer)) {
          issue(`question ${q.id} answer "${q.answer}" is not one of its option ids`, ["payload", "questions", i, "answer"]);
        }
        const ids = q.options.map((o) => o.id);
        if (new Set(ids).size !== ids.length) issue(`question ${q.id} has duplicate option ids`, ["payload", "questions", i]);
      });
      if (item.section === "READING" && !(item.payload.passages && item.payload.passages.length)) {
        issue("READING item needs payload.passages", ["payload", "passages"]);
      }
      if (item.section === "LISTENING" && !item.payload.audioScript) {
        issue("LISTENING item needs payload.audioScript", ["payload", "audioScript"]);
      }
    }

    if (item.section === "WRITING") {
      const w = item.payload.writing;
      if (!w) {
        issue("WRITING item needs payload.writing", ["payload", "writing"]);
      } else {
        // Tasks 53/54 must declare the official character band and match it exactly.
        const band = WRITING_CHAR_BANDS[w.taskNumber];
        if (band && (w.charMin !== band.min || w.charMax !== band.max)) {
          issue(`Task ${w.taskNumber} character band must be ${band.min}–${band.max}`, ["payload", "writing"]);
        }
      }
    }
  });

export type TopikItem = z.infer<typeof itemSchema>;
