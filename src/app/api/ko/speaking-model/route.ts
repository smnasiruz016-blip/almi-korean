// RR-480 · Speaking model answers, AFTER the learner's attempt at the task.
//
// The two models per task (mid and high, levels labelled "AlmiKorean estimate"), their pre-rendered audio,
// why the high one is better, and the task-4 dialogue text. Static pack text: no AI, no cost. The browser
// sends `attempted: true` only once the answer timer has run (or the learner stopped the recording).
// Same access as the speaking page: signed in, and paid or inside the free 48 hours.
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { hasPracticeAccess } from "@/lib/free-access";
import { speakingModels } from "@/lib/speaking";
import { logRefusal } from "@/lib/observability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<NextResponse> {
  const user = await getCurrentUser();
  if (!user) {
    logRefusal({ route: "/api/ko/speaking-model", status: 401, reason: "no-session", req });
    return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });
  }
  if (!hasPracticeAccess(user)) {
    logRefusal({ route: "/api/ko/speaking-model", status: 402, reason: "not-paid", req, userId: user.id });
    return NextResponse.json({ ok: false, error: "Practice access needed", upgradeUrl: "/pricing" }, { status: 402 });
  }
  let body: { taskId?: unknown; attempted?: unknown };
  try {
    body = (await req.json()) as { taskId?: unknown; attempted?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid body" }, { status: 400 });
  }
  if (body.attempted !== true) return NextResponse.json({ ok: false, error: "Answer the task first." }, { status: 400 });
  const models = typeof body.taskId === "string" ? speakingModels(body.taskId) : null;
  if (!models) return NextResponse.json({ ok: false, error: "Unknown task" }, { status: 404 });
  return NextResponse.json({ ok: true, models });
}
