import type { Metadata } from "next";
import { Article } from "@/components/Article";
import { AuthAwareLink } from "@/components/AuthAwareLink";
import { TrialText } from "@/components/TrialText";
import { canonical } from "@/lib/site";

export const metadata: Metadata = {
  title: "Pricing — AlmiKorean",
  description:
    "Simple, honest pricing: try free for 48 hours, no card. Then $12/month. Cancel anytime. Both TOPIK tracks, full practice and mock access, and 100% original material.",
  alternates: { canonical: canonical("/pricing") },
};

const INCLUDED = [
  "Both tracks (TOPIK I and II), full practice and mock access",
  "Total-based level estimates with per-section contribution",
  "Writing composer with live character counter + criteria feedback (labelled estimate)",
  "Timing matched to the real per-section limits",
  "100% original material — flat monthly price, cancel in one click",
];

export default function Page() {
  return (
    <Article
      eyebrow="Pricing"
      title="Simple, honest pricing"
      lede={<TrialText>Try free for 48 hours, no card. Then $12/month. Cancel anytime.</TrialText>}
    >
      <ul className="space-y-2">
        {INCLUDED.map((li) => (
          <li key={li} className="flex gap-2"><span className="text-almi-teal">✓</span>{li}</li>
        ))}
      </ul>
      {/* RR-480 round 3: a signed-in learner never sees the 48-hour offer */}
      <AuthAwareLink href="/signup" className="inline-flex rounded-full bg-almi-coral px-7 py-3 font-semibold text-almi-ink hover:bg-almi-coral-deep hover:text-almi-on-dark" signedIn={{ href: "/account", label: "Go to your account →" }}>
        Try free for 48 hours, no card
      </AuthAwareLink>
      <p className="text-sm text-almi-text-muted">
        {/* RR-495: the free-48-hours sentence is for signed-out visitors only */}
        <TrialText signedIn="">No card for the free 48 hours.</TrialText>{" "}
        When you unlock, $12 is charged at checkout and then monthly; cancel anytime from your account.
        Billing is handled securely at checkout. Prices shown in USD; your bank may convert to your local currency.
      </p>
    </Article>
  );
}
