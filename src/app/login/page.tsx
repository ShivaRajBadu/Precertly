import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getUser } from "@/lib/auth";
import { login } from "@/app/actions/auth";
import { ActionForm, Submit } from "@/components/action-form";
import { AuthShell } from "@/components/logo";

export const metadata: Metadata = { title: "Sign in" };

const loginBreadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Precertly", "item": "https://www.precertly.site/" },
    { "@type": "ListItem", "position": 2, "name": "Sign in", "item": "https://www.precertly.site/login" }
  ]
} as const;

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; reset?: string }> }) {
  if (await getUser()) redirect("/app");
  const { next, reset } = await searchParams;
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(loginBreadcrumb) }}
      />
      <AuthShell title="Sign in">
        {reset && <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Password updated. Sign in with your new password.</p>}
        <ActionForm action={login} hidden={{ next: next ?? "" }} className="space-y-4">
          <div>
            <label className="label" htmlFor="email">Work email</label>
            <input className="input" id="email" name="email" type="email" autoComplete="username" required />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          <Submit className="btn-blue w-full" pendingText="Signing in…">Sign in</Submit>
        </ActionForm>
        <p className="muted mt-6">New practice? <Link className="font-semibold text-cobalt underline" href="/signup">Start a 30-day pilot</Link></p>
        <p className="muted mt-2">Forgot your password? Your practice manager can send you a reset link from Settings.</p>
      </AuthShell>
    </>
  );
}
