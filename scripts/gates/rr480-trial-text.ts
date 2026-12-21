// RR-480 round 3 · offline proof: a signed-in learner never sees "Try free for 48 hours" on the home page, in the header,
// or on any other public page (no database, no network). The CELPIP way (almi-celpip #32): text and buttons that carry the
// offer ask /api/me first (TrialText / AuthAwareLink, or the header's own AuthNav switch), or sit in a server branch that
// only a signed-out visitor reaches.
//   npx tsx scripts/gates/rr480-trial-text.ts          GREEN on the real files
//   npx tsx scripts/gates/rr480-trial-text.ts --red    the same checks on origin/master's files (must be RED)
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { trialTextFor, withoutTrial, TRIAL_PHRASE } from "../../src/lib/trial-text";
import { OFFER_LINE } from "../../src/lib/offer";

const ROOT = join(__dirname, "..", "..");
const RED = process.argv.includes("--red");
const read = (p: string) =>
  (RED ? execFileSync("git", ["show", `origin/master:${p}`], { cwd: ROOT, encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "ignore"] }) : readFileSync(join(ROOT, p), "utf8")).replace(/\r\n/g, "\n");

let passed = 0, failed = 0;
const t = (name: string, fn: () => void) => {
  try { fn(); passed++; console.log(`  PASS  ${name}`); }
  catch (e) { failed++; console.log(`  FAIL  ${name}\n        ${String((e as Error).message).split("\n")[0].slice(0, 600)}`); }
};

t("signed in: the offer line loses the trial clause and keeps the price", () => {
  assert.equal(trialTextFor("in", OFFER_LINE), "$12/month. Cancel anytime.");
});
t("before /api/me answers: no trial words either (no flash for a signed-in learner)", () => {
  assert.ok(!trialTextFor("unknown", OFFER_LINE).includes(TRIAL_PHRASE));
});
t("signed out: the owner's offer line is unchanged", () => {
  assert.equal(trialTextFor("out", OFFER_LINE), OFFER_LINE);
});
t("every home-page offer sentence reads cleanly without the trial clause", () => {
  assert.equal(withoutTrial("Try free for 48 hours, no card. Then $12/month. Cancel anytime · Both TOPIK tracks (I + II) · 100% original material, never copied"), "$12/month. Cancel anytime · Both TOPIK tracks (I + II) · 100% original material, never copied");
  assert.equal(withoutTrial("Try free for 48 hours, no card. Then $12/month. Cancel anytime. Nothing is charged unless you choose to unlock."), "$12/month. Cancel anytime. Nothing is charged unless you choose to unlock.");
  assert.equal(withoutTrial("Try free for 48 hours, no card"), "");
});

// ── every public page and component: the phrase renders only behind the sign-in probe ───────────────────────
const files = (() => {
  const out: string[] = [];
  const walk = (d: string) => {
    for (const f of readdirSync(join(ROOT, d))) {
      const p = `${d}/${f}`;
      if (statSync(join(ROOT, p)).isDirectory()) walk(p);
      else if (/\.tsx$/.test(f)) out.push(p);
    }
  };
  walk("src/app");
  walk("src/components");
  // (app) pages need a session and are the account's own billing screens; /signup is the sign-up form itself (a signed-in
  // learner is never linked to it: every /signup button is an AuthAwareLink); API routes render nothing.
  return out.filter((p) => !/^src\/app\/(\(app\)|api|signup)\//.test(p));
})();

function bareOffers(file: string, src: string): string[] {
  const out: string[] = [];
  let i = -1;
  while ((i = src.indexOf(TRIAL_PHRASE, i + 1)) !== -1) {
    const line = src.slice(src.lastIndexOf("\n", i) + 1, src.indexOf("\n", i));
    const before = src.slice(0, i);
    if (/^\s*(\/\/|\*|\{\/\*)/.test(line)) continue; // a comment
    if (/^\s*"?description"?:|^\s*description:/.test(line)) continue; // page metadata (search snippet), not page text
    const open = Math.max(before.lastIndexOf("<TrialText>"), before.lastIndexOf("<AuthAwareLink"));
    const close = Math.max(before.lastIndexOf("</TrialText>"), before.lastIndexOf("</AuthAwareLink>"));
    if (open > close) continue; // inside the probe-aware text or link
    const k = before.lastIndexOf("{!user ? (");
    if (k !== -1 && !before.slice(k).includes(") : (")) continue; // server branch: signed out only
    // the header: AuthNav draws the CTA only in its signed-out branch (after "loggedIn ? ( … ) : (")
    if (file === "src/components/AuthNav.tsx") {
      const a = before.lastIndexOf("me === null ?"), b = before.lastIndexOf("loggedIn ? ("), c = before.lastIndexOf(") : (");
      if (a !== -1 && b > a && c > b) continue;
    }
    // a data string: allowed only when the file renders that data through <TrialText> and never bare
    if (/^\s*a: "/.test(line) && src.split("{item.a}").length === src.split(/<TrialText(?: signedIn=\{item\.aIn\})?>\{item\.a\}<\/TrialText>/).length) continue;
    out.push(`${file}: ${line.trim().slice(0, 100)}`);
  }
  return out;
}

t("no public page or header draws \"Try free for 48 hours\" without asking /api/me first", () => {
  const bare = files.flatMap((f) => { let s = ""; try { s = read(f); } catch { return []; } return bareOffers(f, s); });
  assert.deepEqual(bare, [], `${bare.length} bare: ${bare.join(" | ")}`);
});

t("self-check: the rule catches the offer moved into the header's signed-in branch, and a bare home-page button", () => {
  const nav = read("src/components/AuthNav.tsx");
  const bad = nav.replace(/(\) : loggedIn \? \(\s*<Link href="\/account"[^>]*>)/, "$1Try free for 48 hours ");
  assert.notEqual(bad, nav, "sabotage did not apply");
  assert.equal(bareOffers("src/components/AuthNav.tsx", bad).length, 1);
  assert.equal(bareOffers("src/app/page.tsx", '<Link href="/signup">Try free for 48 hours</Link>').length, 1);
});

t("the header asks /api/me and shows neither set until it answers", () => {
  const s = read("src/components/AuthNav.tsx");
  assert.ok(/fetch\("\/api\/me"/.test(s), "AuthNav does not ask /api/me");
  assert.ok(/me === null \? \(\s*<span aria-hidden/.test(s), "AuthNav does not show a blank while /api/me is unanswered");
});

t("the probe-aware pieces ask /api/me (the header's own endpoint) and hide the offer until it answers", () => {
  const hook = read("src/components/useAuthState.ts");
  assert.ok(/fetch\("\/api\/me"/.test(hook), "useAuthState does not ask /api/me");
  const link = read("src/components/AuthAwareLink.tsx");
  assert.ok(/if \(state === "unknown"\) return null;/.test(link), "AuthAwareLink draws something before /api/me answers");
  assert.ok(/if \(state === "in"\) \{\s*if \(!signedIn\) return null;/.test(link), "AuthAwareLink draws the offer to a signed-in learner");
});

// ── RR-495: free-48-hours words that are only true for a signed-out visitor (or while the account's 48 hours run) ──────
t("RR-495 home FAQ: every answer that speaks of the free 48 hours has a signed-in answer without them", () => {
  const s = read("src/app/page.tsx");
  const items = [...s.matchAll(/a: "([^"]*)",(?:\s*\/\/[^\n]*)?(?:\s*aIn: "([^"]*)",)?/g)];
  assert.ok(items.length >= 5, `found ${items.length} FAQ answers`);
  const bad = items.filter((m) => /48 hours/.test(m[1]) && /\b(start|need no card)\b/.test(m[1]) && (m[2] === undefined || /48/.test(m[2]))).map((m) => m[1].slice(0, 60));
  assert.deepEqual(bad, [], `signed in still reads: ${bad.join(" | ")}`);
  assert.ok(s.includes("<TrialText signedIn={item.aIn}>{item.a}</TrialText>"), "the FAQ does not hand the signed-in answer to TrialText");
  assert.equal(trialTextFor("in", "Yes — create an account and your free 48 hours start straight away, with no card.", "Yes — you are signed in, so you can go straight to Practice."), "Yes — you are signed in, so you can go straight to Practice.");
});
t("RR-495 pricing: \"No card for the free 48 hours\" only behind the sign-in probe", () => {
  const s = read("src/app/pricing/page.tsx");
  assert.ok(!/(^|[^>])No card for the free 48 hours/m.test(s.replace(/<TrialText signedIn="">No card for the free 48 hours\.<\/TrialText>/g, "")), "the free-48-hours sentence is drawn for everyone");
});
t("RR-495 account: a signed-in learner never reads \"Try free\"; \"your free 48 hours have started\" only while they run", () => {
  const s = read("src/app/(app)/account/page.tsx").split("\n").filter((l) => !/^\s*(\/\/|\{\/\*|\*)/.test(l) && !/^\s+hours left, or that they are over\)/.test(l)).join("\n");
  assert.ok(!/Try free/.test(s), "/account draws \"Try free\" to a signed-in learner");
  assert.ok(/sp\.welcome && !paid && isTasteActive\(user\)/.test(s), "the welcome line does not ask whether the 48 hours still run");
});
t("RR-495 mock gate: \"open during your free 48 hours\" only while the account's 48 hours run", () => {
  const s = read("src/app/mock/[track]/page.tsx");
  const at = [...s.matchAll(/Section practice is open during your free 48 hours/g)].map((m) => m.index ?? 0);
  assert.ok(at.length > 0, "the line is gone (the test would prove nothing)");
  const bare = at.filter((i) => !s.slice(Math.max(0, i - 40), i).endsWith('isTasteActive(user) ? "'));
  assert.equal(bare.length, 0, "the mock gate tells every non-paid account that practice is open in its free 48 hours");
});

console.log(`\nRR-480 trial-text gate${RED ? " (origin/master files)" : ""}: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
