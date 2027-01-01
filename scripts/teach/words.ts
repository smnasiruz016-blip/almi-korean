// THE WORD CHECK. A Korean word carries its particles and endings with it (학교에, 친구는), so every run of Hangul in a lesson must be CUT completely into what
// the learner has met by then:
//   1. a word taught in this lesson or an earlier one: its card, or a form of it that the pack gives (한 for 하나, 을 and 를),
//   2. a word that a grammar example of this lesson or an earlier one shows,
//   3. a declared name, or a declared word or set phrase (from its lesson on).
// The 40 letter cards are signs, not words: their syllables (가, 나 …) count only where they stand alone, or everything could be cut into them. In the letters lesson (Lesson 0) one block alone (안, 앙, 암) is practice of the script, not a word.
// Used by the importer and, for the served bundle, by the gate. Placement questions are not checked: they must hold words above the learner's level.
// The pack's own checker (tools/check_units.py) judges the same rule by word and by letter; this check is the app's own proof for what it really serves.
import type { Lesson, TeachBundle } from "../../src/teach/engine/types";

export type DeclaredFile = { declaredNames?: { word: string; type: string }[]; declaredWords?: { lesson: string; word: string; reason: string }[]; chunkWords?: { lesson: string; word: string; reason: string }[]; soundExamples?: { lesson: string; words: string[] } };

/** Problems in the declared lists themselves. */
export function checkDeclared(d: DeclaredFile, lessons: Pick<Lesson, "id">[]): string[] {
  const errs: string[] = [], ids = new Set(lessons.map((l) => l.id));
  for (const x of d.declaredNames ?? []) if (!x.word?.trim() || !x.type?.trim()) errs.push(`declaredNames: "${x.word}" needs word and type`);
  for (const [k, list] of Object.entries({ declaredWords: d.declaredWords ?? [], chunkWords: d.chunkWords ?? [] })) for (const x of list) if (!x.word?.trim() || !x.reason?.trim() || !ids.has(x.lesson)) errs.push(`${k}: "${x.word}" needs its lesson and a reason`);
  return errs;
}
/** Kept in the bundle: "word" = everywhere, "lesson:word" = from that lesson on. */
export const declaredWords = (d: DeclaredFile) => [...new Set([...(d.declaredNames ?? []).map((x) => x.word), ...[...(d.declaredWords ?? []), ...(d.chunkWords ?? [])].map((x) => `${x.lesson}:${x.word}`)])].sort();

/** The forms the pack gives for a word (한, 을, 갔어요 …) are met with the word, from its lesson on. */
export const givenForms = (lessons: { id: string; words: { counterForm?: string; forms?: { text: string }[] }[] }[]) => lessons.flatMap((l) => l.words.flatMap((x) => [...(x.forms ?? []).map((f) => f.text), ...(x.counterForm ? [x.counterForm] : [])].map((f) => `${l.id}:${f}`)));

const SIGN = "가-힣ㄱ-ㆎ", RUN = new RegExp(`[${SIGN}]+`, "gu"), GAP = new RegExp(`[${SIGN}]*＿+[${SIGN}]*`, "gu"), SAID = /\[[^\]]*\]/gu;
/** The runs of Hangul of a text. A run with a gap in it is left out: a part of it is what the learner must find. [머거요] is a sound, not a word. */
export const tokens = (s: string) => s.normalize("NFC").replace(SAID, " ").replace(GAP, " ").match(RUN) ?? [];
/** The part of a run that no known word covers, or null when the whole run can be cut into known words. */
export function outside(run: string, known: Set<string>): string | null {
  const ok = [true]; let far = 0;
  for (let i = 0; i < run.length; i++) if (ok[i]) for (let n = 1; n <= 12 && i + n <= run.length; n++) if (known.has(run.slice(i, i + n))) { ok[i + n] = true; far = Math.max(far, i + n); }
  return ok[run.length] ? null : run.slice(far);
}

export function checkWords(b: Pick<TeachBundle, "lessons">, declared: string[]): string[] {
  const errs: string[] = [], known = new Set<string>(), signs = new Set<string>();
  const learn = (text: string) => tokens(text).forEach((t) => known.add(t));
  declared.filter((x) => !/^[a-z]\d-\d\d-/.test(x)).forEach(learn);
  for (const l of [...b.lessons].sort((x, y) => (x.level < y.level ? -1 : x.level > y.level ? 1 : x.order - y.order))) {
    l.words.forEach((w) => (/^jm-/.test(w.id) ? tokens(w.text).forEach((t) => signs.add(t)) : learn(w.text)));
    l.grammar.forEach((g) => g.examples.forEach((e) => { learn(e.text); if (e.reading) learn(e.reading); }));
    declared.filter((x) => x.startsWith(`${l.id}:`)).forEach((x) => learn(x.slice(l.id.length + 1)));
    const one = (text: string | undefined, w: string) => { for (const t of tokens(text ?? "")) { const x = signs.has(t) || [...t].every((c) => /[ㄱ-ㆎ]/u.test(c)) || (l.order === 0 && t.length === 1) ? null : outside(t, known); if (x) errs.push(`lesson ${l.id} ${w}: "${x}" in "${text}" is not taught by then, not a given form, not shown in the grammar and not declared`); } };
    /** A text with digits is checked as it is read. */
    const both = (t: { text: string; reading?: string } | undefined, w: string) => one(t?.reading ?? t?.text, w);
    l.dialogues.forEach((d) => d.lines.forEach((t) => both(t, "dialogue"))); l.speaking.forEach((t) => both(t, "speaking")); both(l.talk.opening, "talk");
    // wrong options may hold wrong forms, so of the options only the right one is checked
    l.exercises.forEach((e) => { const w = `exercise ${e.id}`; [e.show, ...(e.hear ?? [])].forEach((t) => both(t, w)); if (e.type === "CHOICE") { const o = e.options[e.correct]; if (o && "text" in o) both(o, w); } else if (e.type === "ORDER") (e.pieces.every((p) => p.text.length < 2) /* the syllables of ONE word */ ? [e.order.map((i) => e.pieces[i].text).join("")] : e.pieces.map((p) => p.text)).forEach((x) => one(x, w)); else if (!e.show?.text.includes("＿")) one(e.accepted[0], w); else one(e.show.text.replace(/＿+/u, e.accepted[0]), w); /* the sentence with its gap filled */ }); // the other accepted answers only forgive a learner who knows more
  }
  return errs;
}

/** Every taught word is the subject of at least one question somewhere in the course. */
export function checkTested(b: Pick<TeachBundle, "lessons">): string[] {
  const asked = new Set(b.lessons.flatMap((l) => l.exercises.flatMap((e) => e.tests)));
  return b.lessons.flatMap((l) => l.words.filter((x) => !asked.has(x.id)).map((x) => `lesson ${l.id}: no question tests "${x.text}" (${x.id})`));
}
/** Roman Urdu that slipped into an English field. Only words that are not English; what stands in quotation marks is a quote. */
// A sentence about Urdu may hold Urdu words, and "(sound: ya)" is a sound: both are taken out before the check.
const URDU = /\b(aap|apna|apni|apne|hai|hain|hoon|mein|nahin|nahi|kya|kyun|kaise|kaisa|yeh|woh|lafz|alfaaz|jumla|sahi|ghalat|likhein|chunein|sunein|karein|tarteeb|aur|lekin|matlab|jaisi|jaisa|wala|wali|shukriya|sawal|jawab|muzakkar|muannas|zameer|sifat|unka|uska|liye|sath|pehle|baad)\b/i;
export function checkEnglish(o: unknown, path = ""): string[] {
  if (Array.isArray(o)) return o.flatMap((x, i) => checkEnglish(x, `${path}[${(x as { id?: string })?.id ?? i}]`));
  if (!o || typeof o !== "object") return [];
  return Object.entries(o).flatMap(([k, v]) => { if (k !== "en" || typeof v !== "string") return checkEnglish(v, `${path}.${k}`); const m = URDU.exec(v.replace(/\(sounds?:[^)]*\)/g, " ").replace(/[^.]*\bUrdu\b[^.]*(?:… hai)?[.]?/g, " ")); return m ? [`${path}: Roman Urdu "${m[0]}" in the English text "${v.slice(0, 80)}"`] : []; });
}
