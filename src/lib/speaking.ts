// RR-480 · Speaking practice: 20 sets × 6 tasks from the 2026 pack (content/pack2026/KOREAN_pack_SPEAKING.json,
// original AlmiKorean writing). Server-only: the model answers stay here and are sent by /api/ko/speaking-model
// only after the learner's attempt at the task.
//
// What is OFFICIAL (frozen spec §4): Speaking is a separate test, 6 questions, 30 minutes, scored 0–200, with six
// task types. What is NOT confirmed: the per-task prep/answer seconds and the task order — so every task here is
// labelled "AlmiKorean practice format", and the model answers' levels are "AlmiKorean estimate".
import pack from "../../content/pack2026/KOREAN_pack_SPEAKING.json";
import audio from "@/data/speaking-audio.json";
import art from "@/data/speaking-art.json";

type Clip = { url: string; durationSec: number; bytes: number; voice: string };
type Model = { level_estimate: string; text: string; hangul_syllables: number; voice: string };
type PackTask = {
  task_id: string; number: number; type_ko: string; type_en: string; prep_seconds: number; answer_seconds: number; timing_status: string;
  task_card: { ko: string; en: string; picture_description?: string; data_description?: string; data_note?: string };
  audio: { prompt_text: string; prompt_voice: string; dialogue?: { speaker: string; voice: string; text: string }[] };
  learner_role?: string;
  model_answers: { mid: Model; high: Model };
  why_high_is_better: string;
};
type PackSet = { set_id: string; title: string; tasks: PackTask[] };

const SETS = (pack as unknown as { sets: PackSet[] }).sets;
const CLIPS = audio as Record<string, Clip>;
// RR-480 round 3 · the drawn pictures (tasks 2–3) and charts (task 5), built by scripts/pack2026/build-bank.ts
const ART = art as unknown as Record<string, { pictures?: string[]; chart?: string; chartSize?: [number, number] }>;
/** the words of one picture: one picture = the whole description; a story = its "Picture N:" part */
function pictureAlt(desc: string, panel: number, panels: number): string {
  if (panels === 1) return desc.replace(/^One picture\.\s*/, "");
  const parts = desc.split(/Picture (\d):\s*/).slice(1);
  const i = parts.indexOf(String(panel + 1));
  return `Picture ${panel + 1}: ${(parts[i + 1] ?? "").trim()}`;
}

/** What the browser receives for a task: no model answers. */
export type SpeakingTask = {
  id: string; number: number; typeKo: string; typeEn: string; prepSeconds: number; answerSeconds: number; timingLabel: string;
  cardKo: string; cardEn: string; picture?: string; data?: string;
  pictures?: { src: string; alt: string }[]; chart?: { src: string; width: number; height: number }; dataNote?: string; learnerRole?: string;
  promptAudio?: string; dialogueAudio?: string; dialogue?: { speaker: string; text: string }[];
};
export type SpeakingSet = { id: string; title: string; tasks: SpeakingTask[] };
export type SpeakingModels = {
  mid: { text: string; level: string; audio?: string };
  high: { text: string; level: string; audio?: string };
  whyHighIsBetter: string;
};

export function speakingSets(): { id: string; title: string }[] {
  return SETS.map((s) => ({ id: s.set_id, title: s.title }));
}

export function speakingSet(id: string): SpeakingSet | null {
  const s = SETS.find((x) => x.set_id === id);
  if (!s) return null;
  return {
    id: s.set_id,
    title: s.title,
    tasks: s.tasks.map((t) => ({
      id: t.task_id, number: t.number, typeKo: t.type_ko, typeEn: t.type_en, prepSeconds: t.prep_seconds, answerSeconds: t.answer_seconds,
      timingLabel: t.timing_status, cardKo: t.task_card.ko, cardEn: t.task_card.en, picture: t.task_card.picture_description,
      data: t.task_card.data_description, dataNote: t.task_card.data_note, learnerRole: t.learner_role,
      pictures: ART[t.task_id]?.pictures?.map((src, i, all) => ({ src, alt: pictureAlt(t.task_card.picture_description ?? "", i, all.length) })),
      chart: ART[t.task_id]?.chart ? { src: ART[t.task_id].chart!, width: ART[t.task_id].chartSize![0], height: ART[t.task_id].chartSize![1] } : undefined,
      promptAudio: CLIPS[`${t.task_id}-prompt`]?.url, dialogueAudio: CLIPS[`${t.task_id}-dialogue`]?.url,
      // the dialogue text is the listening part of task 4: shown only after the attempt (with the models)
    })),
  };
}

/** The model answers for a task (server-side; sent after the attempt). */
export function speakingModels(taskId: string): (SpeakingModels & { dialogue?: { speaker: string; text: string }[] }) | null {
  for (const s of SETS) for (const t of s.tasks) {
    if (t.task_id !== taskId) continue;
    return {
      mid: { text: t.model_answers.mid.text, level: t.model_answers.mid.level_estimate, audio: CLIPS[`${t.task_id}-mid`]?.url },
      high: { text: t.model_answers.high.text, level: t.model_answers.high.level_estimate, audio: CLIPS[`${t.task_id}-high`]?.url },
      whyHighIsBetter: t.why_high_is_better,
      dialogue: t.audio.dialogue?.map((d) => ({ speaker: d.speaker, text: d.text })),
    };
  }
  return null;
}

/** For the content gate: every task and the clip names it needs. */
export function speakingAudioNeeds(): { task: string; clip: string; voices: string[] }[] {
  const out: { task: string; clip: string; voices: string[] }[] = [];
  for (const s of SETS) for (const t of s.tasks) {
    out.push({ task: t.task_id, clip: `${t.task_id}-prompt`, voices: [t.audio.prompt_voice] });
    if (t.audio.dialogue?.length) out.push({ task: t.task_id, clip: `${t.task_id}-dialogue`, voices: [...new Set(t.audio.dialogue.map((d) => d.voice))].sort() });
    out.push({ task: t.task_id, clip: `${t.task_id}-mid`, voices: [t.model_answers.mid.voice] });
    out.push({ task: t.task_id, clip: `${t.task_id}-high`, voices: [t.model_answers.high.voice] });
  }
  return out;
}
export const SPEAKING_CLIPS = CLIPS;
