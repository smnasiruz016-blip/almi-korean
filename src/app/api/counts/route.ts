// RR-480 · the TRUE live counts for the home page, computed from the database (KoreanItem), never typed
// into the page. Items = rows; questions = the objective questions inside them (jsonb array length).
// Public, counts only, no PII. Cached at the edge for 10 minutes so the home page stays static and cheap.
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Row = { track: string; section: string; items: bigint | number; questions: bigint | number };

export async function GET(): Promise<NextResponse> {
  try {
    const { prisma } = await import("@/lib/prisma");
    const rows = await prisma.$queryRaw<Row[]>`
      SELECT track::text AS track, section::text AS section, count(*) AS items,
             coalesce(sum(jsonb_array_length(coalesce(payload->'questions', '[]'::jsonb))), 0) AS questions
      FROM "KoreanItem" GROUP BY 1, 2`;
    const counts = rows.map((r) => ({ track: r.track, section: r.section, items: Number(r.items), questions: Number(r.questions) }));
    return NextResponse.json({ ok: true, source: "database", counts }, { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=600" } });
  } catch {
    // No number is better than a made-up one: the home page shows nothing when the DB cannot answer.
    return NextResponse.json({ ok: false, source: "database", counts: [] }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
