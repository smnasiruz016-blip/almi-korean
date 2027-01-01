"use client";
// THE HANGUL PAD: every FILL answer of this course can be typed without a Korean keyboard; the letters join into blocks as on one. A phone's or a
// computer's own Korean keyboard works in the same field. Under the field stands a kind note when letters did not join, or when Latin letters were typed
// (romanization is never an answer). The teaching engine (src/teach) is a shared copy and is not changed for this: the pad finds its answer field by the
// language of the field, puts itself under it, and goes when the answer is checked or the field is gone.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ROWS, add, back, typing } from "./hangul";

type Pad = { field: HTMLInputElement; host: HTMLElement };
const NOTE = {
  loose: { en: "The letters did not join into a block. Please use the Korean keyboard or the keys below.", ur: "Huroof mil kar block nahin bane. Meharbani karke Korean keyboard ya neeche wali keys istemal karein.", ar: "لم تجتمع الحروف في مقطع. يُرجى استعمال لوحة المفاتيح الكورية أو المفاتيح أدناه." },
  latin: { en: "Please write in Hangul, not in Latin letters.", ur: "Meharbani karke Hangul mein likhein, Latin huroof mein nahin.", ar: "يُرجى الكتابة بالهانغول، لا بالحروف اللاتينية." },
};
/** The explanation language of the page, read from the exercise the field stands in. */
const uiOf = (f: HTMLElement): "en" | "ur" | "ar" => { const l = f.closest("[lang]:not(input)")?.getAttribute("lang") ?? "en"; return l.startsWith("ar") ? "ar" : l.startsWith("ur") ? "ur" : "en"; };

/** Puts `next(before the cursor)` in the place of what stands before the cursor, as if it had been typed. */
function edit(field: HTMLInputElement, next: (before: string) => string) {
  const a = field.selectionStart ?? field.value.length, b = field.selectionEnd ?? a, before = next(field.value.slice(0, a)), value = before + field.value.slice(b);
  if (field.maxLength > 0 && value.length > field.maxLength) return;
  // the setter of the element itself: React then sees the change as typed
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, value);
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.focus();
  requestAnimationFrame(() => field.setSelectionRange(before.length, before.length));
}

export function HangulPad() {
  const [pads, setPads] = useState<Pad[]>([]), [note, setNote] = useState<{ field: HTMLInputElement; what: "loose" | "latin" } | null>(null);
  useEffect(() => {
    let now: Pad[] = [], wait: ReturnType<typeof setTimeout> | undefined;
    const look = () => {
      const fields = [...document.querySelectorAll<HTMLInputElement>('.teach input[lang="ko-KR"]')].filter((f) => !f.readOnly);
      const keep = now.filter((b) => fields.includes(b.field) && b.host.isConnected && b.field.nextElementSibling === b.host);
      const gone = now.filter((b) => !keep.includes(b)), more = fields.filter((f) => !keep.some((b) => b.field === f));
      if (!gone.length && !more.length) return;
      gone.forEach((b) => b.host.remove());
      now = [...keep, ...more.map((field) => {
        field.setAttribute("autocorrect", "off");
        field.setAttribute("autocapitalize", "off");
        field.spellcheck = false;
        const host = document.createElement("div");
        field.after(host);
        return { field, host };
      })];
      setPads(now);
    };
    // A block grows letter by letter (ㅎ, 하, 한), so the note waits until the typing rests.
    const typed = (e: Event) => { const f = e.target; if (!(f instanceof HTMLInputElement) || f.lang !== "ko-KR") return; clearTimeout(wait); setNote(null); wait = setTimeout(() => { const what = typing(f.value); if (what && f.isConnected && !f.readOnly) setNote({ field: f, what }); }, 1200); };
    look();
    const watch = new MutationObserver(look);
    watch.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["readonly"] });
    document.addEventListener("input", typed);
    return () => { watch.disconnect(); clearTimeout(wait); document.removeEventListener("input", typed); now.forEach((b) => b.host.remove()); };
  }, []);
  const KEY = "min-h-[44px] rounded-xl border border-almi-ink/20 bg-white px-1 text-lg text-almi-ink hover:border-almi-teal";
  return pads.map(({ field, host }, n) => {
    const key = (label: string, on: () => void, name?: string) => <button key={label} type="button" aria-label={name} onMouseDown={(e) => e.preventDefault()} onClick={on} className={KEY}>{label}</button>, ui = uiOf(field);
    return createPortal(
      <>
        <p role="status" data-testid="typing-note" lang={ui === "ur" ? "ur-Latn" : ui} dir={ui === "ar" ? "rtl" : "ltr"} className="mt-2 text-almi-coral-deep">{note?.field === field ? NOTE[note.what][ui] : ""}</p>
        <div role="group" aria-label="Hangul pad" data-testid="hangul-pad" lang="ko" dir="ltr" className="ko mt-3 grid max-w-md grid-cols-7 gap-1">
          {ROWS.flatMap((row) => [...row].map((k) => key(k, () => edit(field, (s) => add(s, k)))))}
          {key("␣", () => edit(field, (s) => `${s} `), "space")}{key("⌫", () => edit(field, back), "delete the last letter")}
        </div>
      </>, host, `pad-${n}`);
  });
}
