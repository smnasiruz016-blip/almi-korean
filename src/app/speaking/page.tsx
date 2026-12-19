import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { needsEmailVerification, isBillingEnabled } from "@/lib/access";
import { hasPracticeAccess } from "@/lib/free-access";
import { speakingSet, speakingSets } from "@/lib/speaking";
import { SPEAKING } from "@/lib/topik/exam-format";
import { SpeakingRunner } from "@/components/SpeakingRunner";
import { PracticeGate } from "@/components/PracticeGate";
import { EmailVerifyBanner } from "@/components/EmailVerifyBanner";
import { canonical } from "@/lib/site";

export const metadata: Metadata = {
  title: "TOPIK Speaking practice",
  description: "Practise the six TOPIK Speaking task types with prep and answer timers, record yourself in the browser, then hear two model answers.",
  alternates: { canonical: canonical("/speaking") },
};

// RR-480 · Speaking practice. Same access as section practice (signed in; paid or inside the free 48 hours).
// The task cards reach the browser; the model answers do not — /api/ko/speaking-model sends them after the attempt.
export default async function Page({ searchParams }: { searchParams: Promise<{ set?: string }> }) {
  const { set: setParam } = await searchParams;
  const user = await getCurrentUser();
  const open = user ? hasPracticeAccess(user) : false;
  if (user && !open) redirect("/account");
  const sets = speakingSets();
  const set = setParam ? speakingSet(setParam) : null;

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-bold text-almi-ink">TOPIK Speaking practice</h1>
      <p className="mt-3 text-almi-text">
        The TOPIK Speaking test is a separate test from the paper and IBT tests: {SPEAKING.questions} questions, about {SPEAKING.minutes} minutes,
        scored 0–{SPEAKING.scoreMax}. Here you practise its six task types. The prep and answer times below are an{" "}
        <strong>AlmiKorean practice format</strong>, not confirmed official timings.
      </p>
      {!user ? (
        <div className="mt-8 rounded-2xl border border-almi-line bg-almi-paper p-6">
          <h2 className="text-lg font-semibold text-almi-ink">Sign in to practise</h2>
          <p className="mt-2 text-sm text-almi-text">Create your account to practise TOPIK Speaking. Try free for 48 hours, no card. Then $12/month. Cancel anytime.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/signup" className="inline-flex rounded-full bg-almi-coral px-6 py-2.5 font-semibold text-almi-ink hover:bg-almi-coral-deep hover:text-almi-on-dark">Create free account</Link>
            <Link href="/login" className="inline-flex rounded-full border border-almi-line px-6 py-2.5 font-medium text-almi-ink hover:border-almi-coral">Log in</Link>
          </div>
        </div>
      ) : !open ? (
        needsEmailVerification(user) ? <div className="mt-8"><EmailVerifyBanner email={user.email} /></div> : <PracticeGate billingLive={isBillingEnabled()} />
      ) : set ? (
        <div className="mt-8">
          <Link href="/speaking" className="text-sm text-almi-text-muted underline">All speaking sets</Link>
          <h2 className="mt-2 text-xl font-semibold text-almi-ink">{set.title}</h2>
          <SpeakingRunner key={set.id} set={set} />
        </div>
      ) : (
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {sets.map((s, i) => (
            <Link key={s.id} href={`/speaking?set=${s.id}`} className="rounded-2xl border border-almi-line bg-almi-paper p-5 hover:border-almi-coral">
              <p className="font-semibold text-almi-ink">Set {i + 1}</p>
              <p className="mt-1 text-sm text-almi-text">{s.title}</p>
              <p className="mt-1 text-xs text-almi-text-muted">6 tasks · AlmiKorean practice format</p>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
