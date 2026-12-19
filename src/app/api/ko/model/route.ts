// RR-480 · Writing model answers, AFTER the learner submits.
//
// The model answers (Tasks 51–54: the accepted forms per blank; the high and mid models with their
// notes, AlmiKorean estimates) are no longer carried in any page's props — a hidden element still ships
// the text to the browser. The composer asks for them here once the learner has submitted an answer, and
// the mock review asks once the run is finished. Static bank text: no AI, no cost.
//
// Same access as the practice pages and /api/ko/submit: signed in, and paid or inside the free 48 hours.
// The learner's own text is required (non-empty) for practice; a finished mock posts `finished: true`.
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { hasPracticeAccess } from "@/lib/free-access";
import { getItemByStableId } from "@/lib/items";
import { logRefusal } from "@/lib/observability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { items?: { itemId?: string; text?: string }[]; finished?: boolean };

export async function POST(req: Request): Promise<NextResponse> {
  const user = await getCurrentUser();
  if (!user) {
    logRefusal({ route: "/api/ko/model", status: 401, reason: "no-session", req });
    return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });
  }
  if (!hasPracticeAccess(user)) {
    logRefusal({ route: "/api/ko/model", status: 402, reason: "not-paid", req, userId: user.id });
    return NextResponse.json({ ok: false, error: "Practice access needed", upgradeUrl: "/pricing" }, { status: 402 });
  }
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid body" }, { status: 400 });
  }
  const posted = Array.isArray(body.items) ? body.items.slice(0, 8) : [];
  if (!posted.length) return NextResponse.json({ ok: false, error: "Missing items" }, { status: 400 });
  const models: Record<string, unknown> = {};
  for (const p of posted) {
    const id = typeof p?.itemId === "string" ? p.itemId : "";
    const item = id ? getItemByStableId(id) : undefined;
    if (!item || item.section !== "WRITING") return NextResponse.json({ ok: false, error: `Unknown writing item: ${id}` }, { status: 404 });
    const wrote = typeof p.text === "string" && p.text.trim().length > 0;
    if (!wrote && body.finished !== true) return NextResponse.json({ ok: false, error: "Submit an answer first." }, { status: 400 });
    models[id] = item.payload.modelAnswer ?? null;
  }
  return NextResponse.json({ ok: true, models });
}
