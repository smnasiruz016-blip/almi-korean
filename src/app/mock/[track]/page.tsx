import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { hasPaidAccess, needsEmailVerification, isBillingEnabled } from "@/lib/access";
import { hasPracticeAccess } from "@/lib/free-access";
import { isTasteActive } from "@/lib/taste";
import { toMockItem } from "@/lib/items";
import { topikMockSection, epsMockSection, isEpsForm, EPS_FORMS, EPS_MOCK, packMockSection, parsePackForm, PACK_MOCK_NUMBERS, ibtFormSection, parseIbtForm } from "@/lib/mock-forms";
import { PBT, IBT, TIMINGS_LINE, SEPARATE_TESTS_LINE, OFFICIAL_LINKS } from "@/lib/topik/exam-format";
import { MockRunner } from "@/components/MockRunner";
import { EpsMockRunner } from "@/components/EpsMockRunner";
import { PracticeGate } from "@/components/PracticeGate";
import { EmailVerifyBanner } from "@/components/EmailVerifyBanner";
import { canonical } from "@/lib/site";
import type { TopikTrack } from "@prisma/client";

const TRACK_MAP: Record<string, TopikTrack> = { "topik-i": "TOPIK_I", "topik-ii": "TOPIK_II", "eps-topik": "EPS_TOPIK" };
const TRACK_LABEL: Record<TopikTrack, string> = { TOPIK_I: "TOPIK I", TOPIK_II: "TOPIK II", EPS_TOPIK: "EPS-TOPIK style" };

export async function generateMetadata({ params }: { params: Promise<{ track: string }> }): Promise<Metadata> {
  const { track } = await params;
  const tk = TRACK_MAP[track];
  if (!tk) return {};
  if (tk === "EPS_TOPIK") {
    return {
      title: "EPS-TOPIK style mock test",
      description: "EPS-TOPIK style practice: two full mock forms of Reading and Listening, timed. We show a score out of 100; the real test is out of 200.",
      alternates: { canonical: canonical(`/mock/${track}`) },
    };
  }
  return {
    title: `${TRACK_LABEL[tk]} mock test`,
    description: `Sit a sequenced ${TRACK_LABEL[tk]} mock and get a practice level estimate from your combined total. No section floors — the total decides your level.`,
    alternates: { canonical: canonical(`/mock/${track}`) },
  };
}

export default async function Page({ params, searchParams }: { params: Promise<{ track: string }>; searchParams: Promise<{ form?: string }> }) {
  const { track } = await params;
  const { form: formParam } = await searchParams;
  const tk = TRACK_MAP[track];
  if (!tk) notFound();

  // RR-397: paid only. The sequenced mock is never part of the free 48 hours (as AlmiOET's full mock).
  const user = await getCurrentUser();
  const paid = hasPaidAccess(user);

  // A logged-in user inside the free 48 hours sees the honest "part of AlmiKorean Pro" card below; after the 48 hours a
  // non-paid user goes to /account ("Your free 48 hours are over"). Logged-out visitors keep the public sign-in surface
  // below (SEO untouched). Owner/paid pass through.
  if (user && !paid && !hasPracticeAccess(user)) redirect("/account");

  // toMockItem (= toRunnerItem minus the listening script, RR-441) strips the answer key before anything reaches the browser; the mock is
  // marked by /api/ko/submit when the run finishes.
  // Every branch goes through toMockItem, and the TOPIK_I case is an empty array rather
  // than a conditional spread: a spread into a served object cannot be proved by inspection
  // to exclude the key, which is precisely the hole a key would slip back through.
  // ORDER[TOPIK_I] has no WRITING step, so the empty array is never reached by the runner.
  // RR-439: the forms come from src/lib/mock-forms.ts (TOPIK I L30+R40; TOPIK II L50 + Tasks 51–54
  // one each + R50; EPS forms A/B R20+L20). The content gate checks the same functions.
  const isEps = tk === "EPS_TOPIK";
  const form = isEps && isEpsForm(formParam) ? formParam : null;
  const topik = tk === "TOPIK_I" || tk === "TOPIK_II" ? tk : null;
  // RR-480: ?form=m1..m10 = one of the 10 pack mocks of this track; ?form=core = the original mock; no form = the picker.
  const packNo = topik ? parsePackForm(formParam) : null;
  // RR-480: ?form=ibt1..ibt10 = practice in the IBT format, assembled from pack mock n (lib/mock-forms.ts ibtFormSection).
  const ibtNo = topik ? parseIbtForm(formParam) : null;
  const topikForm = topik && (packNo || ibtNo || formParam === "core") ? (packNo ? `m${packNo}` : ibtNo ? `ibt${ibtNo}` : "core") : null;
  const bank = topik && topikForm
    ? ibtNo
      ? {
          LISTENING: ibtFormSection(topik, ibtNo, "LISTENING").map(toMockItem),
          READING: ibtFormSection(topik, ibtNo, "READING").map(toMockItem),
          WRITING: ibtFormSection(topik, ibtNo, "WRITING").map(toMockItem),
        }
      : packNo
      ? {
          LISTENING: packMockSection(topik, packNo, "LISTENING").map(toMockItem),
          READING: packMockSection(topik, packNo, "READING").map(toMockItem),
          WRITING: topik === "TOPIK_II" ? packMockSection(topik, packNo, "WRITING").map(toMockItem) : [],
        }
      : {
          LISTENING: topikMockSection(topik, "LISTENING").map(toMockItem),
          READING: topikMockSection(topik, "READING").map(toMockItem),
          WRITING: topik === "TOPIK_II" ? topikMockSection(topik, "WRITING").map(toMockItem) : [],
        }
    : null;
  const epsBank = form
    ? { READING: epsMockSection(form, "READING").map(toMockItem), LISTENING: epsMockSection(form, "LISTENING").map(toMockItem) }
    : null;

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-bold text-almi-ink">{TRACK_LABEL[tk]} mock test</h1>
      {isEps ? (
        <p className="mt-3 text-almi-text">
          EPS-TOPIK style practice: Reading then Listening on one {EPS_MOCK.minutes}-minute clock, scored out of {EPS_MOCK.totalPoints}. Two
          different forms, A and B, built from AlmiKorean&apos;s own questions. Nothing is marked until you finish.
        </p>
      ) : (
        <>
          <p className="mt-3 text-almi-text">
            Work through each section in order, on the official section clock. Nothing is marked until you finish — then your total
            decides your practice level estimate. There are no section minimums.
          </p>
          {/* RR-480: the official timings (frozen spec §1–2) and the honest IBT/Speaking line. */}
          <p className="mt-3 rounded-xl bg-almi-bg-peach/30 p-3 text-sm text-almi-text">{TIMINGS_LINE[tk as "TOPIK_I" | "TOPIK_II"]}</p>
          <p className="mt-2 text-xs text-almi-text-muted">
            {SEPARATE_TESTS_LINE} Official pages: <a className="underline" href={OFFICIAL_LINKS.topik} rel="noopener">topik.go.kr</a>{" "}·{" "}
            <a className="underline" href={OFFICIAL_LINKS.niied} rel="noopener">NIIED</a>.
          </p>
        </>
      )}
      {!user ? (
        <div className="mt-8 rounded-2xl border border-almi-line bg-almi-paper p-6">
          <h2 className="text-lg font-semibold text-almi-ink">The sequenced mock is part of AlmiKorean Pro</h2>
          <p className="mt-2 text-sm text-almi-text">Try free for 48 hours, no card: section practice and one AI-scored Writing. The mock unlocks for $15/month. Cancel anytime.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/signup" className="inline-flex rounded-full bg-almi-coral px-6 py-2.5 font-semibold text-almi-ink hover:bg-almi-coral-deep hover:text-almi-on-dark">Create free account</Link>
            <Link href="/login" className="inline-flex rounded-full border border-almi-line px-6 py-2.5 font-medium text-almi-ink hover:border-almi-coral">Log in</Link>
          </div>
        </div>
      ) : !paid ? (
        needsEmailVerification(user) ? (
          <div className="mt-8"><EmailVerifyBanner email={user.email} /></div>
        ) : (
          <PracticeGate
            billingLive={isBillingEnabled()}
            heading="The sequenced mock is part of AlmiKorean Pro"
            // RR-495: "open during your free 48 hours" only while this account's 48 hours run (never after they end, never to an ex-subscriber)
            body={`${isTasteActive(user) ? "Section practice is open during your free 48 hours (no card). " : ""}The full sequenced TOPIK mock — combined scoring and a practice level estimate — is part of AlmiKorean Pro: $15 is charged at checkout and then monthly; cancel anytime.`}
          />
        )
      ) : (
        <div className="mt-8">
          {topik && bank && topikForm ? (
            <MockRunner key={topikForm} track={topik} form={topikForm} bank={bank} format={ibtNo ? "IBT" : "PBT"} />
          ) : topik ? (
            <div>
              <p className="text-sm text-almi-text">Choose a mock. Each is a full {topik === "TOPIK_I" ? "TOPIK I" : "TOPIK II"} paper: {PBT[topik].totalMinutes} minutes, out of {PBT[topik].totalMax}.</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {PACK_MOCK_NUMBERS.map((n) => (
                  <Link key={n} href={`/mock/${track}?form=m${n}`} className="rounded-2xl border border-almi-line bg-almi-paper p-5 hover:border-almi-coral">
                    <p className="font-semibold text-almi-ink">Mock {n}</p>
                    <p className="mt-1 text-xs text-almi-text-muted">{PBT[topik].order.map((s) => `${s[0]}${s.slice(1).toLowerCase()} ${PBT[topik].minutes[s]} min`).join(" → ")}</p>
                  </Link>
                ))}
                <Link href={`/mock/${track}?form=core`} className="rounded-2xl border border-almi-line bg-almi-paper p-5 hover:border-almi-coral">
                  <p className="font-semibold text-almi-ink">Original mock</p>
                  <p className="mt-1 text-xs text-almi-text-muted">The first AlmiKorean mock, built from the core practice bank</p>
                </Link>
              </div>
              <h2 className="mt-8 text-lg font-semibold text-almi-ink">Practice in the IBT format</h2>
              <p className="mt-1 text-sm text-almi-text">
                The computer-based TOPIK (IBT) is shorter: {IBT[topik].order.map((s) => `${s[0]}${s.slice(1).toLowerCase()} ${IBT[topik].questions[s]}${s === "WRITING" ? " tasks" : " questions"} in ${IBT[topik].minutes[s]} min`).join(", ")}; {IBT[topik].totalMinutes} minutes, scored out of {IBT[topik].totalMax}. These forms use AlmiKorean&apos;s paper-style questions on the IBT clock and scale — the IBT&apos;s own item types (word and sentence insertion, drag-and-drop ordering) are not reproduced.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {PACK_MOCK_NUMBERS.map((n) => (
                  <Link key={n} href={`/mock/${track}?form=ibt${n}`} className="rounded-2xl border border-almi-line bg-almi-paper p-5 hover:border-almi-coral">
                    <p className="font-semibold text-almi-ink">IBT-format form {n}</p>
                    <p className="mt-1 text-xs text-almi-text-muted">Practice in the IBT format · {IBT[topik].totalMinutes} min · out of {IBT[topik].totalMax}</p>
                  </Link>
                ))}
              </div>
            </div>
          ) : epsBank && form ? (
            <EpsMockRunner key={form} form={form} bank={epsBank} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {EPS_FORMS.map((f) => (
                <Link key={f} href={`/mock/eps-topik?form=${f}`} className="rounded-2xl border border-almi-line bg-almi-paper p-6 hover:border-almi-coral">
                  <p className="font-semibold text-almi-ink">Form {f.toUpperCase()}</p>
                  <p className="mt-2 text-sm text-almi-text">Reading {EPS_MOCK.perSection} + Listening {EPS_MOCK.perSection} · {EPS_MOCK.minutes} minutes · out of {EPS_MOCK.totalPoints}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
