// Logged-in app shell. The family GlobalHeader + GlobalFooter come from the
// root layout — this wrapper adds the left Sidebar nav (desktop fixed rail /
// mobile drawer) and gates access with requireUser. Only genuinely private
// pages live under (app); the public SEO surface (home, /practice and its
// attempt pages, /mock, guides, study-in-korea, …) stays under the root layout
// so it keeps rendering to anonymous visitors and stays statically generated.

import { redirect } from "next/navigation";
import { destroySession } from "@/lib/auth";
import { requireTeachUser } from "@/lib/teach/guest";
import { canAccessAdmin } from "@/lib/access";
import { Sidebar } from "@/components/Sidebar";
import { EmailVerifyBanner } from "@/components/EmailVerifyBanner";

async function logoutAction() {
  "use server";
  await destroySession();
  redirect("/");
}

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // The same as requireUser(), except on a Vercel preview, where the teacher may be tried as a guest. Every page still asks for itself.
  const user = await requireTeachUser();

  return (
    <div className="bg-almi-bg">
      {!user.emailVerifiedAt && <EmailVerifyBanner email={user.email} />}
      <Sidebar email={user.email} isAdmin={canAccessAdmin(user.email)} logout={logoutAction} />
      <main className="px-4 py-8 sm:px-6 md:ml-60 md:px-8">
        <div className="mx-auto w-full max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
