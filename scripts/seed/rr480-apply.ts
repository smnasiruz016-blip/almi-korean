// RR-480 · put the 2026 pack bank (src/data/items-pack2026.json) into KoreanItem — CREATE-ONLY.
// The app serves and marks from the bundled bank; these rows exist so attempts can be saved against a
// real KoreanItem row (KoreanAttempt.itemId FK) and so the home page's live counts come from the DB.
//
//   npx tsx scripts/seed/rr480-apply.ts                         DRY RUN (default): reads only, prints the plan
//   npx tsx scripts/seed/rr480-apply.ts --write --yes-insert    WRITE: inserts the missing rows, then reads each one back
//
// Never updates, never deletes, never touches users, attempts, payments or scores. A row that already
// exists with the same {track, section, title} is left exactly as it is: if its content differs from
// the bank it is LISTED (an update needs the owner's GREEN) and never written. Payloads are compared by
// CONTENT (Postgres jsonb reorders keys). The database address comes from the environment only and is
// never printed.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient, Prisma, type TopikTaskType, type TopikDifficulty, type TopikTrack, type TopikSkill } from "@prisma/client";
import { itemSchema, type TopikItem } from "../../src/lib/topik/items";
import { prisma443 } from "./db-443";

const WRITE = process.argv.includes("--write") && process.argv.includes("--yes-insert");
const HALF = process.argv.includes("--write") !== process.argv.includes("--yes-insert");

export function canon(v: unknown): string {
  return JSON.stringify(v, (_k, x) =>
    x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x as object).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : x,
  );
}

type Row = { id: string; track: string; section: string; title: string; taskType: string; difficulty: string; prompt: string | null; topicTag: string | null; guidanceNote: string | null; payload: unknown };
export type Plan = { create: TopikItem[]; unchanged: number; differs: string[] };

/** Pure: what the write would do. Only `create` is ever written. */
export function plan(items: TopikItem[], rows: Row[]): Plan {
  const key = (t: string, s: string, title: string) => `${t}|${s}|${title}`;
  const byKey = new Map(rows.map((r) => [key(r.track, r.section, r.title), r]));
  const out: Plan = { create: [], unchanged: 0, differs: [] };
  for (const it of items) {
    const r = byKey.get(key(it.track, it.section, it.title));
    if (!r) { out.create.push(it); continue; }
    const diffs: string[] = [];
    if (r.taskType !== it.taskType) diffs.push("taskType");
    if (r.difficulty !== it.difficulty) diffs.push("difficulty");
    if ((r.topicTag ?? null) !== (it.topicTag ?? null)) diffs.push("topicTag");
    if ((r.guidanceNote ?? null) !== (it.guidanceNote ?? null)) diffs.push("guidanceNote");
    if (canon(r.payload) !== canon(it.payload)) diffs.push("payload");
    if (diffs.length) out.differs.push(`${it.track}/${it.section}/${it.title}: ${diffs.join(", ")}`);
    else out.unchanged++;
  }
  return out;
}

const tally = (xs: { track: string; section: string }[]) => xs.reduce<Record<string, number>>((a, x) => ((a[`${x.track}/${x.section}`] = (a[`${x.track}/${x.section}`] ?? 0) + 1), a), {});

async function main() {
  if (HALF) { console.error("✗ a write needs BOTH --write and --yes-insert; got only one. Nothing done."); process.exit(2); }
  const items = (JSON.parse(readFileSync(join(process.cwd(), "src", "data", "items-pack2026.json"), "utf8")) as unknown[]).map((r) => itemSchema.parse(r));
  // port 443 (Neon WebSocket) unless RR480_TCP=1 asks for the plain 5432 client
  const prisma = process.env.RR480_TCP === "1" ? new PrismaClient() : prisma443();
  try {
    const rows = (await prisma.koreanItem.findMany({
      select: { id: true, track: true, section: true, title: true, taskType: true, difficulty: true, prompt: true, topicTag: true, guidanceNote: true, payload: true },
    })) as Row[];
    const p = plan(items, rows);
    console.log(`=== RR-480 apply — ${WRITE ? "WRITE (create-only)" : "DRY RUN (nothing is written)"} ===`);
    console.log(`pack bank: ${items.length} items  ${JSON.stringify(tally(items))}`);
    console.log(`database before: ${rows.length} rows  ${JSON.stringify(tally(rows))}`);
    console.log(`would create: ${p.create.length}  ${JSON.stringify(tally(p.create))}`);
    console.log(`already present and identical (left alone): ${p.unchanged}`);
    console.log(`already present but DIFFERENT (never written; an update needs the owner's GREEN): ${p.differs.length}`);
    for (const x of p.differs.slice(0, 30)) console.log(`   ✗ ${x}`);
    console.log(`updates: 0 · deletes: 0 (this script has no update or delete path)`);
    if (!WRITE || p.create.length === 0) return;

    await prisma.$transaction(async (tx) => {
      await tx.koreanItem.createMany({
        data: p.create.map((it) => ({
          track: it.track as TopikTrack, section: it.section as TopikSkill, taskType: it.taskType as TopikTaskType, difficulty: it.difficulty as TopikDifficulty,
          title: it.title, prompt: it.prompt ?? null, topicTag: it.topicTag ?? null, guidanceNote: it.guidanceNote ?? null, payload: it.payload as Prisma.InputJsonValue,
        })),
        skipDuplicates: true, // never a second row for a {track, section, title}
      });
    }, { timeout: 300_000, maxWait: 60_000 });

    // read EACH created row back and compare it with the bank by content
    const after = (await prisma.koreanItem.findMany({
      where: { title: { in: p.create.map((i) => i.title) } },
      select: { id: true, track: true, section: true, title: true, taskType: true, difficulty: true, prompt: true, topicTag: true, guidanceNote: true, payload: true },
    })) as Row[];
    const again = plan(p.create, after);
    const total = await prisma.koreanItem.count();
    console.log(`\n✓ written. read back ${after.length}/${p.create.length}: identical ${again.unchanged}, missing ${again.create.length}, different ${again.differs.length}`);
    console.log(`database after: ${total} rows`);
    if (again.create.length || again.differs.length) process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && /rr480-apply\.ts$/.test(process.argv[1].replace(/\\/g, "/"))) {
  main().catch((e) => { console.error(String(e?.message ?? e).replace(/postgres(ql)?:\/\/\S+/g, "<address hidden>")); process.exit(1); });
}
