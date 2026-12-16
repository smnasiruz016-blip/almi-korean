// RR-439 · put the bundled bank (src/data/items-batch1.json, 310 items) into KoreanItem, keyed by
// {track, section, title}. Never deletes, never touches users, attempts, payments or scores.
//
//   npx tsx scripts/seed/rr439-apply.ts                              DRY RUN (default): reads only, prints counts
//   RR439_WRITE=yes npx tsx scripts/seed/rr439-apply.ts --confirm    WRITE: needs BOTH the flag and the variable
//
// Expected against production before RR-439: create 218 (the new items) · update 20 (the Batch-1
// writing items gain payload.modelAnswer) · unchanged 72. Any other kind of change to an existing
// row (text, options, answers, tags…) is listed and NEVER written: the write is refused unless
// --leave-drift is also given, and then those rows are left exactly as they are.
//
// The EPS_TOPIK enum value must exist (migration 7_rr439_eps_topik_track) before the write; the dry
// run reports whether it does. Payloads are compared by CONTENT (Postgres jsonb reorders keys).
// The database address comes from the environment only and is never printed.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient, Prisma, type TopikTaskType, type TopikDifficulty, type TopikTrack, type TopikSkill } from "@prisma/client";
import { itemSchema, type TopikItem } from "../../src/lib/topik/items";

const WRITE = process.argv.includes("--confirm") && process.env.RR439_WRITE === "yes";
const HALF = process.argv.includes("--confirm") !== (process.env.RR439_WRITE === "yes");

/** stable JSON: object keys sorted at every depth, so jsonb's key order cannot fake a difference */
export function canon(v: unknown): string {
  return JSON.stringify(v, (_k, x) =>
    x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x as object).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : x,
  );
}

type Row = { id: string; track: string; section: string; title: string; taskType: string; difficulty: string; prompt: string | null; topicTag: string | null; guidanceNote: string | null; payload: unknown };
type Plan = { create: TopikItem[]; modelOnly: { row: Row; item: TopikItem }[]; unchanged: number; otherChange: string[]; dbOnly: string[] };

/** Pure: what the write would do. */
export function plan(items: TopikItem[], rows: Row[]): Plan {
  const key = (t: string, s: string, title: string) => `${t}|${s}|${title}`;
  const byKey = new Map(rows.map((r) => [key(r.track, r.section, r.title), r]));
  const out: Plan = { create: [], modelOnly: [], unchanged: 0, otherChange: [], dbOnly: [] };
  const inBank = new Set<string>();
  for (const it of items) {
    const k = key(it.track, it.section, it.title);
    inBank.add(k);
    const r = byKey.get(k);
    if (!r) { out.create.push(it); continue; }
    const diffs: string[] = [];
    if (r.taskType !== it.taskType) diffs.push("taskType");
    if (r.difficulty !== it.difficulty) diffs.push("difficulty");
    if ((r.prompt ?? null) !== (it.prompt ?? null)) diffs.push("prompt");
    if ((r.topicTag ?? null) !== (it.topicTag ?? null)) diffs.push("topicTag");
    if ((r.guidanceNote ?? null) !== (it.guidanceNote ?? null)) diffs.push("guidanceNote");
    const live = r.payload as Record<string, unknown>;
    const next = it.payload as Record<string, unknown>;
    if (canon(live) === canon(next)) { if (!diffs.length) out.unchanged++; else out.otherChange.push(`${it.title}: ${diffs.join(", ")}`); continue; }
    const { modelAnswer: _drop, ...nextWithout } = next;
    const liveHasModel = live && typeof live === "object" && "modelAnswer" in live;
    if (!diffs.length && !liveHasModel && canon(live) === canon(nextWithout)) out.modelOnly.push({ row: r, item: it });
    else out.otherChange.push(`${it.title}: ${[...diffs, "payload"].join(", ")}`);
  }
  for (const r of rows) if (!inBank.has(key(r.track, r.section, r.title))) out.dbOnly.push(`${r.track}/${r.section}/${r.title}`);
  return out;
}

const group = (i: { track: string; section: string }) => `${i.track}/${i.section}`;
const tally = (xs: { track: string; section: string }[]) => xs.reduce<Record<string, number>>((a, x) => ((a[group(x)] = (a[group(x)] ?? 0) + 1), a), {});

async function main() {
  if (HALF) { console.error("✗ a write needs BOTH --confirm and RR439_WRITE=yes; got only one. Nothing done."); process.exit(2); }
  const items = (JSON.parse(readFileSync(join(process.cwd(), "src", "data", "items-batch1.json"), "utf8")) as unknown[]).map((r) => itemSchema.parse(r));
  const prisma = new PrismaClient();
  try {
    const enumRows = await prisma.$queryRaw<{ has: boolean }[]>`SELECT 'EPS_TOPIK' = ANY(enum_range(NULL::"TopikTrack")::text[]) AS has`;
    const hasEps = enumRows[0]?.has === true;
    const rows = (await prisma.koreanItem.findMany({
      select: { id: true, track: true, section: true, title: true, taskType: true, difficulty: true, prompt: true, topicTag: true, guidanceNote: true, payload: true },
    })) as Row[];
    const p = plan(items, rows);

    console.log(`=== RR-439 apply — ${WRITE ? "WRITE" : "DRY RUN (nothing is written)"} ===`);
    console.log(`bank: ${items.length} items  ${JSON.stringify(tally(items))}`);
    console.log(`database before: ${rows.length} rows  ${JSON.stringify(tally(rows))}`);
    console.log(`EPS_TOPIK enum value in the database: ${hasEps ? "yes" : "NO (run migration 7_rr439_eps_topik_track first)"}`);
    console.log(`would create: ${p.create.length}  ${JSON.stringify(tally(p.create))}`);
    console.log(`would update (payload.modelAnswer added, nothing else): ${p.modelOnly.length}`);
    console.log(`unchanged: ${p.unchanged}`);
    console.log(`existing rows that differ beyond the model answer (never written): ${p.otherChange.length}`);
    for (const x of p.otherChange.slice(0, 20)) console.log(`   ✗ ${x}`);
    console.log(`rows in the database but not in the bank (left alone): ${p.dbOnly.length}`);
    for (const x of p.dbOnly.slice(0, 20)) console.log(`   · ${x}`);

    if (!WRITE) return;
    // A row that differs from the bank in anything but the model answer is NEVER rewritten here (RR-439
    // only adds). Production has one such row from before RR-439 (TII-R-16, seeded 5 Jul from an earlier
    // draft). The write goes ahead around it only when the owner says so with --leave-drift.
    if (p.otherChange.length && !process.argv.includes("--leave-drift")) {
      console.error("✗ refusing to write: an existing row differs from the bank beyond its model answer. Pass --leave-drift to write everything else and leave those rows exactly as they are.");
      process.exitCode = 1;
      return;
    }
    if (p.otherChange.length) console.log(`leaving ${p.otherChange.length} drifted row(s) untouched (--leave-drift)`);
    if (!hasEps && p.create.some((i) => i.track === "EPS_TOPIK")) { console.error("✗ refusing to write: the EPS_TOPIK enum value is missing — apply the migration first."); process.exitCode = 1; return; }

    await prisma.$transaction(async (tx) => {
      if (p.create.length) {
        await tx.koreanItem.createMany({
          data: p.create.map((it) => ({
            track: it.track as TopikTrack, section: it.section as TopikSkill, taskType: it.taskType as TopikTaskType, difficulty: it.difficulty as TopikDifficulty,
            title: it.title, prompt: it.prompt ?? null, topicTag: it.topicTag ?? null, guidanceNote: it.guidanceNote ?? null, payload: it.payload as Prisma.InputJsonValue,
          })),
          skipDuplicates: true, // never a second row for a {track, section, title}
        });
      }
      for (const { row, item } of p.modelOnly) {
        await tx.koreanItem.update({ where: { id: row.id }, data: { payload: item.payload as Prisma.InputJsonValue } });
      }
    }, { timeout: 300_000, maxWait: 60_000 });

    const after = await prisma.koreanItem.findMany({ select: { track: true, section: true, title: true, payload: true } });
    const again = plan(items, after.map((r) => ({ ...r, id: "", taskType: "", difficulty: "", prompt: null, topicTag: null, guidanceNote: null })) as Row[]);
    console.log(`\n✓ written. database after: ${after.length} rows  ${JSON.stringify(tally(after))}`);
    console.log(`  still to create: ${again.create.length} · writing items without a model answer: ${after.filter((r) => r.section === "WRITING" && !(r.payload as Record<string, unknown>)?.modelAnswer).length}`);
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && /rr439-apply\.ts$/.test(process.argv[1].replace(/\\/g, "/"))) {
  main().catch((e) => { console.error(String(e?.message ?? e).replace(/postgres(ql)?:\/\/\S+/g, "<address hidden>")); process.exit(1); });
}
