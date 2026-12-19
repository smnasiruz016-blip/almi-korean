// RR-480 · One level of the spaced-review deck (words or grammar patterns). Static pack text, no AI.
// Same access as practice: signed in, and paid or inside the free 48 hours.
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { hasPracticeAccess } from "@/lib/free-access";
import { deck } from "@/lib/review-deck";
import { logRefusal } from "@/lib/observability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<NextResponse> {
  const user = await getCurrentUser();
  if (!user) logRefusal({ route: "/api/ko/review-deck", status: 401, reason: "no-session", req });
  if (!user) return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });
  if (!hasPracticeAccess(user)) logRefusal({ route: "/api/ko/review-deck", status: 402, reason: "not-paid", req, userId: user.id });
  if (!hasPracticeAccess(user)) return NextResponse.json({ ok: false, error: "Practice access needed", upgradeUrl: "/pricing" }, { status: 402 });
  const u = new URL(req.url);
  const kind = u.searchParams.get("kind") === "grammar" ? "grammar" : "vocabulary";
  const level = Number(u.searchParams.get("level"));
  if (!Number.isInteger(level) || level < 1 || level > 6) return NextResponse.json({ ok: false, error: "level must be 1–6" }, { status: 400 });
  return NextResponse.json({ ok: true, cards: deck(kind, level) }, { headers: { "Cache-Control": "private, max-age=3600" } });
}
