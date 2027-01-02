import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { hasPracticeAccess } from "@/lib/free-access";
import { canonical } from "@/lib/site";
import { CourseLink } from "@/components/CourseLink";

export const metadata: Metadata = {
  title: "TOPIK mock test — full sequenced practice",
  description:
    "Sit a sequenced TOPIK mock: TOPIK I runs Listening then Reading; TOPIK II adds Writing. Your section scores combine into a total and a practice level estimate from the real cutoffs.",
  alternates: { canonical: canonical("/mock") },
};

const TRACKS = [
  { slug: "topik-i", label: "TOPIK I mock", sub: "Listening → Reading · Levels 1–2 · out of 200" },
  { slug: "topik-ii", label: "TOPIK II mock", sub: "Listening → Writing → Reading · Levels 3–6 · out of 300" },
  // RR-439: EPS-TOPIK style practice, two forms.
  { slug: "eps-topik", label: "EPS-TOPIK style mock", sub: "Reading → Listening · two forms · 50 minutes · our score is out of 100 (the real test: 200)" },
];

export default async function Page() {
  // RR-397: the mock itself is paid only (/mock/[track] shows a free-48-hours account the "part of Pro" card). This list is
  // open to paid users and inside the free 48 hours; after them a non-paid user goes to /account. Logged-out visitors keep
  // this public SEO surface.
  const user = await getCurrentUser();
  if (user && !hasPracticeAccess(user)) redirect("/account");
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <p className="text-xs font-semibold uppercase tracking-widest text-almi-coral">Mock test</p>
      <h1 className="mt-3 text-3xl font-bold text-almi-ink">Sit a sequenced mock</h1>
      <p className="mt-4 text-almi-text">
        Sections run in order, with no marking shown until the end — then your section scores combine into a total and a practice
        level estimate against the real cutoffs. Built from the practice bank, with the full number of questions.
      </p>
      <div className="mt-5">
        <CourseLink />
      </div>
      {/* RR-480 round 3: a signed-in learner never sees the 48-hour offer (this page knows the session on the server) */}
      {!user ? (
        <p className="mt-3 text-sm text-almi-text-muted">
          The full sequenced mock is part of AlmiKorean Pro. Try free for 48 hours, no card (section practice and one AI-scored
          Writing). Then $15/month. Cancel anytime.
        </p>
      ) : (
        <p className="mt-3 text-sm text-almi-text-muted">The full sequenced mock is part of AlmiKorean Pro: $15/month. Cancel anytime.</p>
      )}
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {TRACKS.map((t) => (
          <Link key={t.slug} href={`/mock/${t.slug}`} className="rounded-2xl border border-almi-line bg-almi-paper p-6 hover:border-almi-coral">
            <p className="font-semibold text-almi-ink">{t.label}</p>
            <p className="mt-2 text-sm text-almi-text">{t.sub}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
