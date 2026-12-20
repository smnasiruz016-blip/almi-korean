import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { needsEmailVerification, isBillingEnabled } from "@/lib/access";
import { hasPracticeAccess } from "@/lib/free-access";
import { DATES_2026 } from "@/lib/topik/exam-format";
import { StudyTools } from "@/components/StudyTools";
import { PracticeGate } from "@/components/PracticeGate";
import { EmailVerifyBanner } from "@/components/EmailVerifyBanner";
import { canonical } from "@/lib/site";

export const metadata: Metadata = {
  title: "TOPIK study tools",
  description: "A wrong-answer notebook, a level forecast per section, spaced review of 1,200 words and 240 grammar patterns, and a study plan.",
  alternates: { canonical: canonical("/study") },
};

// RR-480 · Study tools. Same access as section practice. The official dates are the frozen spec's 2026 Korea
// dates only (lib/topik/exam-format.ts); no 2027 date is confirmed there.
const DATES = [
  ...DATES_2026.PBT.map((date) => ({ kind: "TOPIK (paper)", date })),
  ...DATES_2026.IBT.map((date) => ({ kind: "TOPIK IBT", date })),
  ...DATES_2026.SPEAKING.map((date) => ({ kind: "TOPIK Speaking", date })),
].sort((a, b) => a.date.localeCompare(b.date));

export default async function Page() {
  const user = await getCurrentUser();
  const open = user ? hasPracticeAccess(user) : false;
  if (user && !open) redirect("/account");
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-bold text-almi-ink">Study tools</h1>
      <p className="mt-3 text-almi-text">Your missed questions, a level forecast from your recent sets, and daily review of words and grammar.</p>
      {!user ? (
        <div className="mt-8 rounded-2xl border border-almi-line bg-almi-paper p-6">
          <h2 className="text-lg font-semibold text-almi-ink">Sign in to use the study tools</h2>
          <p className="mt-2 text-sm text-almi-text">Try free for 48 hours, no card. Then $12/month. Cancel anytime.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/signup" className="inline-flex rounded-full bg-almi-coral px-6 py-2.5 font-semibold text-almi-ink hover:bg-almi-coral-deep hover:text-almi-on-dark">Create free account</Link>
            <Link href="/login" className="inline-flex rounded-full border border-almi-line px-6 py-2.5 font-medium text-almi-ink hover:border-almi-coral">Log in</Link>
          </div>
        </div>
      ) : !open ? (
        needsEmailVerification(user) ? <div className="mt-8"><EmailVerifyBanner email={user.email} /></div> : <PracticeGate billingLive={isBillingEnabled()} />
      ) : (
        <StudyTools dates={DATES} asOf="18 Dec 2026" />
      )}
    </main>
  );
}
