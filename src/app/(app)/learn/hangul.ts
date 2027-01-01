// HANGUL IN BLOCKS: what the keys of the Hangul pad do. The same joining as a Korean keyboard: ㅎ ㅏ ㄴ → 한, 한 + ㅏ → 하나, 이 + ㄹ + ㄱ → 읽, 읽 + ㅓ → 일거.
const LEAD = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"], VOWEL = [..."ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"];
const FINAL = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];
const PAIR: Record<string, string> = { ㄱㅅ: "ㄳ", ㄴㅈ: "ㄵ", ㄴㅎ: "ㄶ", ㄹㄱ: "ㄺ", ㄹㅁ: "ㄻ", ㄹㅂ: "ㄼ", ㄹㅅ: "ㄽ", ㄹㅌ: "ㄾ", ㄹㅍ: "ㄿ", ㄹㅎ: "ㅀ", ㅂㅅ: "ㅄ" };
const SPLIT = Object.fromEntries(Object.entries(PAIR).map(([a, b]) => [b, a]));
/** The keys, as the course teaches them: the basic consonants, the strong and doubled ones, the vowels. */
export const ROWS = ["ㄱㄴㄷㄹㅁㅂㅅ", "ㅇㅈㅊㅋㅌㅍㅎ", "ㄲㄸㅃㅆㅉ", "ㅏㅑㅓㅕㅗㅛㅜ", "ㅠㅡㅣㅐㅔㅒㅖ", "ㅘㅙㅚㅝㅞㅟㅢ"];

const block = (l: number, v: number, f = 0) => String.fromCharCode(0xac00 + (l * 21 + v) * 28 + f);
const cut = (c: string | undefined): [number, number, number] | null => { const n = (c?.charCodeAt(0) ?? 0) - 0xac00; return n >= 0 && n < 11172 ? [Math.floor(n / 588), Math.floor((n % 588) / 28), n % 28] : null; };

/** One key pressed after `s`. */
export function add(s: string, j: string): string {
  const last = s.at(-1), head = s.slice(0, -1), b = cut(last), v = VOWEL.indexOf(j);
  if (v >= 0) {
    if (b && b[2]) { const f = FINAL[b[2]], [stay, go] = SPLIT[f] ? [...SPLIT[f]] : ["", f], l = LEAD.indexOf(go); return head + block(b[0], b[1], FINAL.indexOf(stay)) + block(l, v); }
    const l = last ? LEAD.indexOf(last) : -1;
    return l >= 0 ? head + block(l, v) : s + j;
  }
  if (b) { const f = FINAL.indexOf(b[2] ? (PAIR[FINAL[b[2]] + j] ?? "-") : j); if (f > 0) return head + block(b[0], b[1], f); }
  return s + j;
}
/** The delete key takes one letter away, not the whole block. */
export function back(s: string): string {
  const b = cut(s.at(-1)), head = s.slice(0, -1);
  if (!b) return head;
  if (!b[2]) return head + LEAD[b[0]];
  return head + block(b[0], b[1], FINAL.indexOf((SPLIT[FINAL[b[2]]] ?? "")[0] ?? ""));
}
/** The keys that make a word (for the test: every answer of the course can be typed). */
export const keysOf = (word: string): string[] => [...word].flatMap((c) => { const b = cut(c); if (!b) return [c]; const f = FINAL[b[2]]; return [LEAD[b[0]], VOWEL[b[1]], ...(SPLIT[f] ?? f)]; });

/** What is wrong with the way an answer is typed, before it is checked: letters that did not join, or Latin letters. */
export const typing = (s: string): "loose" | "latin" | null => (/[a-z]/i.test(s) ? "latin" : /[\u3131-\u318e\u1100-\u11ff]/u.test(s.normalize("NFC")) ? "loose" : null);
