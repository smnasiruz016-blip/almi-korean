// ORDER QUESTIONS HAVE ONE ANSWER. Every arrangement of every ORDER question goes through the app's own marking: exactly one sentence may
// be accepted, and it must be the key. The predicate ends a Korean sentence, so exactly one piece may carry its mark (. ? !) and it must stand last. What a
// machine cannot judge (is another order good Korean?) was read by the pack's reviewers (order_second_solve). The app shows the
// pieces in the pack's own order and never shuffles them, so no question may show its pieces already in the right order.
//   npx tsx scripts/teach/order-check.mts [--list] [--red]
import { readFileSync } from "node:fs";
import { markExercise } from "../../src/teach/engine/mark";
import type { Exercise, TeachBundle } from "../../src/teach/engine/types";

type Order = Extract<Exercise, { type: "ORDER" }>;
/** A whole sentence shows its end: exactly one piece ends with its mark. The blocks of one word need none. */
const ends = (e: Order) => e.pieces.filter((p) => /[.?!]$/u.test(p.text)).length;
const perms = (n: number): number[][] => (n === 0 ? [[]] : perms(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])));
const say = (e: Order, o: number[]) => o.map((i) => e.pieces[i].text).join(" ");

function check(all: Order[], mark = markExercise) {
  const errs: string[] = []; let tried = 0;
  for (const e of all) {
    const key = say(e, e.order), ok = new Set<string>();
    for (const p of perms(e.pieces.length)) { tried++; if (mark(e, p, false)) ok.add(say(e, p)); }
    if (ok.size !== 1 || !ok.has(key)) errs.push(`${e.id}: ${ok.size} accepted sentences (${[...ok].join(" / ") || "none"}), the key is ${key}`);
    const last = ends(e), small = e.pieces.every((p) => p.text.replace(/[.?!]/g, "").length < 2);
    if (small ? last > 1 || (last === 1 && !/[.?!]$/u.test(key)) : last !== 1 || !/[.?!]$/u.test(key)) errs.push(`${e.id}: the pieces do not show where the sentence ends (${key})`);
    if (e.order.every((v, i) => v === i)) errs.push(`${e.id}: its pieces are shown in the right order`);
  }
  return { errs, tried };
}

const bundle = JSON.parse(readFileSync("src/data/teach/bundle.json", "utf8")) as TeachBundle;
const items = bundle.lessons.flatMap((l) => l.exercises).filter((e): e is Order & typeof e => e.type === "ORDER");
if (process.argv.includes("--list")) for (const e of items) console.log(e.id, "|", e.prompt.en, "|", say(e, e.order), "|", e.pieces.map((p) => p.text).join(" / "));
if (process.argv.includes("--red")) {
  const first = items[0], piece = (text: string) => ({ ...first.pieces[0], text });
  const plants: [string, () => string[]][] = [
    ["the marking accepts any order", () => check(items, () => true).errs],
    ["the marking accepts nothing", () => check(items, () => false).errs],
    ["a sentence without its full stop", () => check([{ ...first, pieces: ["역은", "우리 집", "옆이에요"].map(piece), order: [1, 0, 2] }]).errs],
    ["two pieces end the sentence", () => check([{ ...first, pieces: ["네.", "역은", "옆이에요."].map(piece), order: [1, 0, 2] }]).errs],
    ["the end stands in the middle", () => check([{ ...first, pieces: ["어디예요?", "역은", "저기요,"].map(piece), order: [1, 0, 2] }]).errs],
    ["the pieces are shown in the right order", () => check([{ ...first, pieces: ["저기요,", "역은", "어디예요?"].map(piece), order: [0, 1, 2] }]).errs],
  ];
  const blind = plants.filter(([, f]) => !f().length).map(([n]) => n);
  console.log(blind.length ? `ORDER CHECK --red: BLIND to ${blind.join("; ")}` : `ORDER CHECK --red: ${plants.length}/${plants.length} planted faults caught`);
  process.exit(blind.length ? 1 : 0);
}
const { errs, tried } = check(items);
if (!items.length && bundle.packVersion !== null) errs.push("no ORDER question found: the check saw nothing");
for (const e of errs) console.error(`FAIL ${e}`);
console.log(errs.length ? `ORDER CHECK FAIL (${errs.length})` : `ORDER CHECK PASS (${items.length} questions, ${tried} arrangements, one accepted sentence each)`);
process.exit(errs.length ? 1 : 0);
