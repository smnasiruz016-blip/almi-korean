// SOURCES: the word data this course was checked against. JMdict's licence asks for this on a screen of its own, reached from a menu (Sidebar, "Course sources").
import type { Metadata } from "next";
import ABOUT_CREDIT from "@/data/teach/about-credit.json";
import { requireTeachUser } from "@/lib/teach/guest";
import { TARGET_STYLE } from "@/lib/teach/product";
import { profileOf } from "@/lib/teach/store";
import { Said, Say } from "@/teach/ui/parts";

export const metadata: Metadata = { title: "Sources of the course", robots: { index: false } };

export default async function SourcesPage() {
  const { ui } = await profileOf((await requireTeachUser()).id);
  return (
    <div className="space-y-5" data-testid="about-credit">
      <h1 className="text-3xl font-semibold text-almi-ink">Sources of the course</h1>
      <Said ui={ui} className="rounded-2xl border border-almi-ink/10 bg-almi-paper px-4 py-4 leading-relaxed text-almi-text"><Say e={ABOUT_CREDIT.text} ui={ui} tc={TARGET_STYLE} /></Said>
      <ul className="space-y-1">{ABOUT_CREDIT.links.map((l) => <li key={l.url}><a href={l.url} className="inline-flex min-h-[44px] items-center text-almi-teal underline">{l.name}</a></li>)}</ul>
      <p><a href="/learn" className="inline-flex min-h-[44px] items-center font-semibold text-almi-teal underline">Back to the course</a></p>
    </div>
  );
}
