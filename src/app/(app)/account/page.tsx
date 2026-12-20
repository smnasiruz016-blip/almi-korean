import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { FreeTimeBanner } from "@/components/FreeTimeBanner";
import { hasPaidAccess, isBillingEnabled, isOwner } from "@/lib/access";
import { BillingButtons } from "@/components/BillingButtons";
import { ReviewCard } from "@/components/reviews/ReviewCard";
import { isTasteActive } from "@/lib/taste";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const paid = hasPaidAccess(user);
  const billingOn = isBillingEnabled();

  const planLabel = isOwner(user.email)
    ? "Owner — full access"
    : paid
      ? `Active (${user.subscriptionStatus ?? "trialing"})`
      : "Free";

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <p className="text-xs font-semibold uppercase tracking-widest text-almi-coral">Account</p>
      <h1 className="mt-3 text-3xl font-bold text-almi-ink">{user.name ?? user.email}</h1>
      <p className="mt-1 text-sm text-almi-text-muted">{user.email}</p>

      {/* RR-495: "your free 48 hours have started" only while they really run (not for an ex-subscriber or a used trial) */}
      {sp.welcome && !paid && isTasteActive(user) && (
        <div className="mt-6 rounded-2xl border border-almi-coral/30 bg-almi-coral/10 p-4">
          <p className="text-sm text-almi-ink">
            Welcome — your account is ready. Your free 48 hours have started, with no card:{" "}
            <Link href="/practice" className="font-medium text-almi-coral-deep hover:underline">start practising</Link>.
          </p>
        </div>
      )}

      {!paid && (
        <div className="mt-6">
          <FreeTimeBanner user={user} ai="WRITING" />
        </div>
      )}

      <div className="mt-8 rounded-2xl border border-almi-line bg-almi-paper p-6">
        <p className="text-almi-text">Plan: <strong className="text-almi-ink">{planLabel}</strong></p>
        {!paid && (
          <p className="mt-2 text-sm text-almi-text-muted">
            {/* RR-495: a signed-in learner never sees "Try free" here: the free 48 hours start at sign-up (the banner above shows the
                hours left, or that they are over), so this line only states the price */}
            $12/month. Cancel anytime. When you unlock, $12 is charged at checkout and then monthly.
          </p>
        )}
        {isOwner(user.email) ? (
          <p className="mt-2 text-sm text-almi-text-muted">Owner access — practice is open.</p>
        ) : !billingOn ? (
          <p className="mt-3 text-sm text-almi-text-muted">Checkout opens shortly — hang tight.</p>
        ) : (
          <BillingButtons hasSubscription={Boolean(user.stripeSubscriptionId)} />
        )}
      </div>

      <div className="mt-8">
        <ReviewCard />
      </div>

      <div className="mt-6 flex items-center gap-4 text-sm">
        <form action="/api/auth/logout" method="post">
          <button type="submit" className="text-almi-text-muted hover:text-almi-coral">Log out</button>
        </form>
      </div>
    </main>
  );
}
