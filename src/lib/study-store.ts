// RR-480 · Study tools, kept in THIS browser (localStorage): the wrong-answer notebook, the per-section history
// that the level forecast reads, and the spaced-review boxes for the 1,200 words and 240 patterns.
// Client-only. Nothing here is sent to the server; clearing the browser's site data clears it.
import type { RunnerItem } from "@/lib/items";
import type { Graded, Explain } from "@/lib/topik/graded-response";

export type NoteEntry = {
  key: string; // itemId:questionId
  track: string;
  section: string;
  title: string;
  number?: number;
  stem: string;
  options: { id: string; text: string; image?: string }[];
  chosen: string | null;
  correct: string;
  explain: Explain | null;
  at: number;
};
export type HistoryEntry = { track: string; section: string; correct: number; total: number; at: number };
export type ReviewBox = { box: number; due: number };

const NOTE_KEY = "almikorean-notebook:v1";
const HIST_KEY = "almikorean-history:v1";
const REVIEW_KEY = "almikorean-review:v1";
const MAX_NOTES = 400;
const MAX_HISTORY = 200;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, v: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage full or blocked */ }
}

/** After a set is marked: every wrong (or blank) question goes into the notebook; the score goes into the history. */
export function recordMarked(track: string, section: string, items: RunnerItem[], graded: Graded, chosenOf: (itemId: string, questionId: string) => string | undefined): void {
  if (typeof window === "undefined") return;
  const notes = read<NoteEntry[]>(NOTE_KEY, []);
  const byKey = new Map(notes.map((n) => [n.key, n]));
  const at = Date.now();
  for (const it of items) {
    for (const q of it.payload.questions) {
      const m = graded.marks.find((x) => x.itemId === it.id && x.questionId === q.id);
      if (!m) continue;
      const key = `${it.id}:${q.id}`;
      if (m.correct) { byKey.delete(key); continue; } // answered right this time: it leaves the notebook
      byKey.set(key, {
        key, track, section, title: it.title, number: q.number, stem: q.stem,
        options: q.options.map((o) => ({ id: o.id, text: o.text, ...(o.image ? { image: o.image } : {}) })),
        chosen: chosenOf(it.id, q.id) ?? null, correct: m.correctOptionId, explain: m.explain ?? null, at,
      });
    }
  }
  write(NOTE_KEY, [...byKey.values()].sort((a, b) => b.at - a.at).slice(0, MAX_NOTES));
  const hist = read<HistoryEntry[]>(HIST_KEY, []);
  hist.push({ track, section, correct: graded.correct, total: graded.total, at });
  write(HIST_KEY, hist.slice(-MAX_HISTORY));
}

export const readNotebook = () => read<NoteEntry[]>(NOTE_KEY, []);
export const removeNote = (key: string) => write(NOTE_KEY, readNotebook().filter((n) => n.key !== key));
export const readHistory = () => read<HistoryEntry[]>(HIST_KEY, []);

/**
 * Level forecast per section — an AlmiKorean ESTIMATE. The last (up to) 5 marked sets of a section give an
 * accuracy; that accuracy is read as a section score out of 100 (the PBT share), and the forecast says which
 * level the total would reach if every section went the same way. TOPIK has no section levels or minimums.
 */
const CUTS: Record<string, { level: number; min: number }[]> = {
  TOPIK_I: [{ level: 1, min: 80 }, { level: 2, min: 140 }],
  TOPIK_II: [{ level: 3, min: 120 }, { level: 4, min: 150 }, { level: 5, min: 190 }, { level: 6, min: 230 }],
};
const SECTIONS: Record<string, number> = { TOPIK_I: 2, TOPIK_II: 3 };
export function forecast(history: HistoryEntry[]): { track: string; section: string; sets: number; percent: number; level: number | null }[] {
  const groups = new Map<string, HistoryEntry[]>();
  for (const h of history) {
    if (!CUTS[h.track]) continue;
    const k = `${h.track}|${h.section}`;
    groups.set(k, [...(groups.get(k) ?? []), h]);
  }
  return [...groups.entries()].map(([k, hs]) => {
    const [track, section] = k.split("|");
    const last = hs.slice(-5);
    const c = last.reduce((n, h) => n + h.correct, 0);
    const t = last.reduce((n, h) => n + h.total, 0);
    const percent = t ? Math.round((c / t) * 100) : 0;
    const total = percent * SECTIONS[track];
    const level = [...CUTS[track]].reverse().find((x) => total >= x.min)?.level ?? null;
    return { track, section, sets: last.length, percent, level };
  });
}

// ── spaced review (Leitner boxes) ──
export const REVIEW_DAYS = [0, 1, 3, 7, 14, 30];
const DAY = 86_400_000;
export const readReview = () => read<Record<string, ReviewBox>>(REVIEW_KEY, {});
export function grade(id: string, knew: boolean, now = Date.now()): ReviewBox {
  const all = readReview();
  const cur = all[id] ?? { box: 0, due: now };
  const box = knew ? Math.min(cur.box + 1, REVIEW_DAYS.length - 1) : 0;
  const next = { box, due: now + (box === 0 ? 10 * 60_000 : REVIEW_DAYS[box] * DAY) };
  all[id] = next;
  write(REVIEW_KEY, all);
  return next;
}
/** Today's queue: due cards first (oldest due first), then up to `fresh` cards never seen. */
export function queue(ids: string[], fresh = 20, now = Date.now()): string[] {
  const boxes = readReview();
  const due = ids.filter((id) => boxes[id] && boxes[id].due <= now).sort((a, b) => boxes[a].due - boxes[b].due);
  const unseen = ids.filter((id) => !boxes[id]).slice(0, fresh);
  return [...due, ...unseen];
}
