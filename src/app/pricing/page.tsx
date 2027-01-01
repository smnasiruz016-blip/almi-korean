import type { Metadata } from "next";
import { Article } from "@/components/Article";
import { AuthAwareLink } from "@/components/AuthAwareLink";
import { TrialText } from "@/components/TrialText";
import { canonical } from "@/lib/site";
import { teacherReady } from "@/lib/teach/ai";
import { COURSE_IN, COURSE_LINE, ONLY_A1, TALK_LINE } from "@/lib/teach/inside";

export const metadata: Metadata = {
  title: "Pricing — AlmiKorean",
  description:
    "Simple, honest pricing: try free for 48 hours, no card. Then $15/month. Cancel anytime. Both TOPIK tracks, full practice and mock access, and 100% original material.",
  alternates: { canonical: canonical("/pricing") },
};

const INCLUDED = [
  // the conversation is named only where it works (the key is there when the page is built)
  ...(COURSE_IN ? [COURSE_LINE, ...(teacherReady() ? [TALK_LINE] : [])] : []),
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
      lede={<TrialText>Try free for 48 hours, no card. Then $15/month. Cancel anytime.</TrialText>}
    >
      <ul className="space-y-2">
        {INCLUDED.map((li) => (
          <li key={li} className="flex gap-2"><span className="text-almi-teal">✓</span>{li}</li>
        ))}
      </ul>
      {COURSE_IN && <p className="text-sm text-almi-text-muted">{ONLY_A1}</p>}
      {/* RR-480 round 3: a signed-in learner never sees the 48-hour offer */}
      <AuthAwareLink href="/signup" className="inline-flex rounded-full bg-almi-coral px-7 py-3 font-semibold text-almi-ink hover:bg-almi-coral-deep hover:text-almi-on-dark" signedIn={{ href: "/account", label: "Go to your account →" }}>
        Try free for 48 hours, no card
      </AuthAwareLink>
      <p className="text-sm text-almi-text-muted">
        {/* RR-495: the free-48-hours sentence is for signed-out visitors only */}
        <TrialText signedIn="">No card for the free 48 hours.</TrialText>{" "}
        When you unlock, $15 is charged at checkout and then monthly; cancel anytime from your account.
        Billing is handled securely at checkout. Prices shown in USD; your bank may convert to your local currency.
      </p>
    </Article>
  );
}
