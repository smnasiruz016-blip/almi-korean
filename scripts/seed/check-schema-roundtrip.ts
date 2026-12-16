// RR-439: every bank item must parse through the seed schema WITHOUT losing a field — Zod strips
// unknown keys, so a payload field the schema does not know would silently never reach the DB.
// Run: npx tsx scripts/seed/check-schema-roundtrip.ts
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { itemSchema } from "../../src/lib/topik/items";

const bank = JSON.parse(readFileSync(join(process.cwd(), "src", "data", "items-batch1.json"), "utf8")) as { title: string; payload: unknown }[];
const problems: string[] = [];
for (const raw of bank) {
  const r = itemSchema.safeParse(raw);
  if (!r.success) { problems.push(`${raw.title}: ${r.error.issues.map((i) => i.message).join("; ")}`); continue; }
  const canon = (v: unknown): string => JSON.stringify(v, (_k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x));
  if (canon(r.data.payload) !== canon(raw.payload)) problems.push(`${raw.title}: the schema drops part of the payload`);
}
console.log(`schema round-trip: ${bank.length} items, ${problems.length} problem(s)`);
for (const p of problems.slice(0, 10)) console.log(`  ✗ ${p}`);
process.exit(problems.length ? 1 : 0);
