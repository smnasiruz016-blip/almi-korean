// THE KOREAN TEACHER · everything the shared engine (src/teach/engine) needs to know about this product, in one file.
// The engine folder is a copy: it is changed only in its home repository (scripts/gates/engine-fingerprint.mjs says how).
import raw from "@/data/teach/bundle.json";
import type { Explain, Exercise, Lesson, Option, PlacementItem, Target, TeachBundle, TeachConfig, Word } from "@/teach/engine/types";

/** The free Edge voice of each role, as the pack names them: two real voices, every other role is one of them at another pitch. */
export const TEACH_VOICES: Record<string, string> = {
  F1: "ko-KR-SunHiNeural", // women at work; also reads the letters, the words, the examples and the speaking sentences
  F2: "ko-KR-SunHiNeural", // Sana
  F3: "ko-KR-SunHiNeural", // Choi-seonsaengnim, the teacher
  M1: "ko-KR-InJoonNeural", // Bilal
  M2: "ko-KR-InJoonNeural", // Karim
  M3: "ko-KR-InJoonNeural", // men at work
};
/** The derived voices, exactly as the pack's render list gives them. The model voice F1 stays as it is. */
export const TEACH_PITCH: Record<string, string> = { F2: "+12Hz", F3: "-14Hz", M2: "+12Hz", M3: "-12Hz" };
/** A role that also speaks faster or slower. */
export const TEACH_RATE: Record<string, string> = { F2: "+6%", F3: "-6%", M2: "+6%", M3: "-6%" };
/** Who opens the AI conversation, read from the start of the lesson's role text: the teacher, or a man or a woman at work. */
export const talkVoice = (role: string) => { const r = role.slice(0, 90); return /^Choi-seonsaengnim /.test(r) ? "F3" : /^A friendly [^.]*\(a man\)/.test(r) ? "M3" : /^A friendly ([^.]*\(a woman\)|waitress )/.test(r) ? "F1" : "nobody"; };
/** The units a review question names in its own words, "복습 (Unit 6). …" → [6]. */
export const namedUnits = (prompt: string): number[] => (/^복습 \(Units? ([^)]*)\)/.exec(prompt)?.[1].match(/\d+/g) ?? []).map(Number);

/** One word alone is said a little slower: at normal speed it is too short to learn from. */
export const WORD_RATE = "-20%";

/** Hangul blocks, single letters, digits and marks. ＿ is the gap of an exercise; [머거요] is how a word is said. No Latin letter stands in a Korean text. */
const KOREAN = /^[가-힣ㄱ-ㆎ0-9 .,:!?~/()—…＿[\]]+$/u, HANGUL = /^[가-힣 .,!?]+$/u;
/** What is only another way of typing the same Korean becomes the same signs: letters that an old keyboard sends one by one, full-width digits and marks, spaces
 *  (spacing is never tested) and commas. Loose letters (ㅎㅏㄴ), a spelling by sound (머거요) and romanization stay what they are: wrong. */
export const typedAnswer = (r: unknown): unknown => (typeof r === "string" && r.length <= 200
  ? r.normalize("NFC").replace(/[\uff01-\uff5e]/gu, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[\s,、，]+/gu, "") : r);

export const TEACH: TeachConfig = {
  lang: "ko",
  langTag: "ko-KR",
  readingTag: "ko",
  languageName: "Korean (standard Korean of Seoul, polite 해요 style, written in Hangul)",
  audioBase: "/teach/audio",
  voices: Object.keys(TEACH_VOICES),
  checkTarget: (t, _level, where) => { const pron = (t as { pron?: string }).pron; return [
    ...(t.text === t.text.normalize("NFC") && KOREAN.test(t.text) ? [] : [`${where}: "${t.text}" holds a sign that is not written in Korean`]),
    // the clip is made from the reading: a text with a digit must say how it is read
    // (an option that is only a number, "32", is never spoken)
    ...(/[0-9~]/.test(t.text) && !/^\d+$/.test(t.text) && !t.reading ? [`${where}: "${t.text}" has a digit and no reading`] : []),
    ...(t.reading !== undefined && !(t.reading === t.reading.normalize("NFC") && HANGUL.test(t.reading)) ? [`${where}: the reading "${t.reading}" is not Hangul`] : []),
    ...(pron !== undefined && !/^\[[가-힣 ]+\]$/u.test(pron) ? [`${where}: "${pron}" is not how a word is said`] : []),
  ]; },
  lessonLevelName: (level) => level,
  placementLevelName: (level) => level,
  // There is only the A1 course. A learner who did not pass A1 begins at Unit 1. One who passed it is told honestly that the lessons for A2 and
  // B1 do not exist yet, and is offered the A1 review (the pack's placement policy). When those lessons exist, give their level here.
  startAfter: (passed) => (passed === 0 ? "A1" : null),
};

/** How the taught language is marked up on every screen (the classes are in globals.css). A whole run ("저는 사나예요.", "6월 10일", "(으)로", [머거요]) is
 *  ONE piece, with its spaces, marks and digits, so its words stay in order in a right-to-left line. */
const K = "가-힣ㄱ-ㆎ＿";
export const TARGET_STYLE = { langTag: TEACH.langTag, readingTag: TEACH.readingTag, textClass: "ko", readingClass: "said", script: `(?:(?:[([](?=[${K}]))?(?:[0-9][0-9,:]* ?)?[${K}](?:[${K}0-9 ,.:!?…/()[\\]~—-]*[${K}0-9.!?…)\\]])?)`, spaced: TEACH.spaced };

/** The served lessons. IMPORTED, so the build always ships them with the code. Empty until the verified pack is imported. */
export const LESSONS = raw as unknown as TeachBundle;
export const LESSONS_IN = LESSONS.packVersion !== null && LESSONS.lessons.length > 0;
/** The review lesson that a learner placed above the lessons is offered. */
export const REVIEW_ID = LESSONS.lessons.find((l) => l.kind === "review")?.id ?? null;
export const lessonById = (id: string): Lesson | null => LESSONS.lessons.find((l) => l.id === id) ?? null;

const WORDS = new Map<string, Word>(LESSONS.lessons.flatMap((l) => l.words.map((w) => [w.id, w] as const)));
const GRAMMAR = new Map<string, string>(LESSONS.lessons.flatMap((l) => l.grammar.map((g) => [g.id, g.title.en] as const)));
export const wordById = (id: string) => WORDS.get(id) ?? null;
/** For a screen: a grammar point in the learner's own language, a word as it is. */
export const focusOf = (id: string): Explain | null => { const w = WORDS.get(id)?.text; return w ? { en: w, "ur-Latn": w, ar: w } : LESSONS.lessons.flatMap((l) => l.grammar).find((g) => g.id === id)?.title ?? null; };
/** What the AI is told about a weak id. Unknown ids (an older pack) give null and are left out. */
export const labelOf = (id: string): string | null => WORDS.get(id)?.text ?? GRAMMAR.get(id) ?? null;

type Said = { /** how it is said, where the spelling does not show it: [머거요] */ pron?: string };
/** For the browser: clip ids become addresses (a clip that is not ear-checked has none), and the way a word is said stands under it. */
export function clientTarget<T extends Target>(t: T): T {
  const a = t.audio ? LESSONS.audio[t.audio] : undefined, { pron, ...rest } = t as T & Said, said = t.reading ?? pron;
  return { ...(rest as unknown as T), ...(said ? { reading: said } : {}), audio: a?.earCheck === "PASS" ? `${TEACH.audioBase}/${a.file}` : undefined };
}
export const clientWord = (w: Word): Word => clientTarget(w);
/** "How is this said?": the question must not show the answer. The explanation gives it. */
const question = (s: (Target & Said & { hideReading?: boolean }) | undefined): Target | undefined => { if (!s) return s; const { hideReading, reading, pron, ...t } = s, said = reading ?? pron; return said && !hideReading ? { ...t, reading: said } : t; };
/** Who speaks, as a learner reads it (the pack's names are short codes). */
const SPEAKER: Record<string, string> = { Choi: "Choi-seonsaengnim", DrYoon: "Dr Yoon", Yu: "Mr Yu", InfoClerkF: "Information desk", LibraryClerk: "Library clerk", MartStaff: "Shop staff", ShopStaffF: "Shop assistant", ShopStaffM: "Shop assistant", StationStaff: "Station staff", Passerby: "Passer-by", Receptionist: "Clinic reception" };
/** The pieces of ONE word (안 녕 하 세 요) stand together; words have a space between them. The engine joins the pieces of a language whose spaces are not
 *  tested directly, so each word brings its own space. */
const oneWord = (p: Target[]) => p.every((x) => [...x.text.replace(/[.?!]/g, "")].length === 1);
const spaced = (p: Target[]): Target[] => (oneWord(p) ? p : p.map((x) => ({ ...x, text: `${x.text} ` })));
/** The right sentence of an ORDER question. */
export const orderAnswer = (e: Extract<Exercise, { type: "ORDER" }>): Target => ({ text: e.order.map((i) => e.pieces[i].text).join(oneWord(e.pieces) ? "" : " ") });

export type ClientExercise = Pick<Exercise, "id" | "type" | "prompt" | "show"> & { hear?: string[]; options?: Option[]; pieces?: Target[] };
export type ClientLesson = Pick<Lesson, "id" | "title" | "goal" | "words" | "grammar" | "notes" | "dialogues" | "speaking"> & { level: string; exercises: ClientExercise[]; talk: { scene: Lesson["talk"]["scene"]; opening: Target } };

export const clientExercise = (e: Exercise): ClientExercise => ({ id: e.id, type: e.type, prompt: e.prompt, show: question(e.show), hear: e.hear?.map((t) => clientTarget(t).audio ?? ""), ...(e.type === "CHOICE" ? { options: e.options } : e.type === "ORDER" ? { pieces: spaced(e.pieces) } : {}) });
/** After a missed review question: where to go back to. */
export const backTo = (e: Exercise): { id: string; title: Lesson["title"] }[] => (e.back ?? []).flatMap((id) => { const l = lessonById(id); return l ? [{ id, title: l.title }] : []; });
/** No key, no reason, no provenance, and nothing of the AI's instructions leaves the server. */
export function clientLesson(l: Lesson): ClientLesson {
  return {
    id: l.id, level: TEACH.lessonLevelName(l.level), title: l.title, goal: l.goal,
    words: l.words.map(clientWord), grammar: l.grammar.map((g) => ({ ...g, examples: g.examples.map(clientTarget) })),
    notes: l.notes, dialogues: l.dialogues.map((d) => ({ title: d.title, lines: d.lines.map((t) => ({ ...clientTarget(t), speaker: SPEAKER[t.speaker] ?? t.speaker })) })), speaking: l.speaking.map(clientTarget),
    exercises: l.exercises.map(clientExercise),
    talk: { scene: l.talk.scene, opening: clientTarget(l.talk.opening) },
  };
}
export type ClientPlacement = Pick<PlacementItem, "id" | "prompt" | "show" | "options" | "plays"> & { hear?: string[] };
export const clientPlacement = (i: PlacementItem): ClientPlacement => ({ id: i.id, prompt: i.prompt, show: question(i.show), options: i.options, ...(i.hear ? { hear: i.hear.map((t) => clientTarget(t).audio ?? ""), plays: i.plays } : {}) });
