// RR-439 finish · bring ONE drifted KoreanItem row back to the bank version (owner-approved per row).
//
//   npx tsx scripts/seed/fix-drift-row.ts <title>                               DRY RUN (default): reads only
//   RR439_WRITE=yes npx tsx scripts/seed/fix-drift-row.ts <title> --confirm     WRITE: needs BOTH
//
// Safety: uses the same planner as rr439-apply.ts. It goes ahead only when the whole database plan is
// exactly "this one row differs, nothing to create, nothing else to update". Then it updates that row
// alone (taskType, difficulty, prompt, topicTag, guidanceNote, payload) to the bundled bank's version.
// The row id is kept, so attempts that point at it stay linked.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient, Prisma, type TopikTaskType, type TopikDifficulty } from "@prisma/client";
import { itemSchema } from "../../src/lib/topik/items";
import { plan, canon } from "./rr439-apply";

const title = process.argv[2];
const WRITE = process.argv.includes("--confirm") && process.env.RR439_WRITE === "yes";
const HALF = process.argv.includes("--confirm") !== (process.env.RR439_WRITE === "yes");

async function main() {
  if (!title || title.startsWith("--")) { console.error("usage: fix-drift-row.ts <title> [--confirm]"); process.exit(2); }
  if (HALF) { console.error("✗ a write needs BOTH --confirm and RR439_WRITE=yes; got only one. Nothing done."); process.exit(2); }
  const items = (JSON.parse(readFileSync(join(process.cwd(), "src", "data", "items-batch1.json"), "utf8")) as unknown[]).map((r) => itemSchema.parse(r));
  const prisma = new PrismaClient();
  try {
    const rows = await prisma.koreanItem.findMany({ select: { id: true, track: true, section: true, title: true, taskType: true, difficulty: true, prompt: true, topicTag: true, guidanceNote: true, payload: true } });
    const p = plan(items, rows as Parameters<typeof plan>[1]);
    const drifted = p.otherChange.map((x) => x.split(":")[0]);
    console.log(`=== fix one drifted row — ${WRITE ? "WRITE" : "DRY RUN (nothing is written)"} ===`);
    console.log(`database: ${rows.length} rows · would create ${p.create.length} · model-answer updates ${p.modelOnly.length} · unchanged ${p.unchanged} · drifted ${drifted.length} [${drifted.join(", ")}]`);
    const exact = p.create.length === 0 && p.modelOnly.length === 0 && drifted.length === 1 && drifted[0] === title;
    console.log(`would update: ${exact ? `1 row (${title} → the bank version)` : "NOTHING — the plan is not exactly this one row"}`);
    const item = items.find((i) => i.title === title);
    const row = rows.find((r) => r.title === title && item && r.track === item.track && r.section === item.section);
    if (row && item) {
      const q = (v: unknown) => ((v as { questions?: { answer?: string }[] })?.questions ?? []).map((x) => x.answer).join(",");
      console.log(`  live answer ${q(row.payload)} → bank answer ${q(item.payload)}`);
    }
    if (!exact) { process.exitCode = 1; return; }
    if (!WRITE || !row || !item) return;

    await prisma.koreanItem.update({
      where: { id: row.id },
      data: {
        taskType: item.taskType as TopikTaskType, difficulty: item.difficulty as TopikDifficulty, prompt: item.prompt ?? null,
        topicTag: item.topicTag ?? null, guidanceNote: item.guidanceNote ?? null, payload: item.payload as Prisma.InputJsonValue,
      },
    });
    const after = await prisma.koreanItem.findUnique({ where: { id: row.id }, select: { guidanceNote: true, payload: true, taskType: true, difficulty: true, topicTag: true } });
    const same = after && canon(after.payload) === canon(item.payload) && after.guidanceNote === (item.guidanceNote ?? null) && after.taskType === item.taskType && after.difficulty === item.difficulty && after.topicTag === (item.topicTag ?? null);
    const ans = ((after?.payload as { questions?: { answer?: string }[] })?.questions ?? []).map((x) => x.answer).join(",");
    console.log(`\n${same ? "✓" : "✗"} written. live row now ${same ? "MATCHES" : "DOES NOT MATCH"} the bank · answer ${ans}`);
    if (!same) process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
main().catch((e) => { console.error(String(e?.message ?? e).replace(/postgres(ql)?:\/\/\S+/g, "<address hidden>")); process.exit(1); });
