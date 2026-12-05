import Link from "next/link";
import { can, requireUserWithMfa } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { Logo } from "@/components/logo";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUserWithMfa();
  const links = [
    { href: "/app", label: "Queue" },
    { href: "/app/cases/new", label: "New case" },
    { href: "/app/policies", label: "Policies" },
    { href: "/app/settings", label: "Settings" },
    { href: "/security", label: "Security" },
    ...(can(user, "audit.view") ? [{ href: "/app/audit", label: "Audit log" }] : []),
  ];
  return (
    <div className="min-h-screen bg-soft">
      <header className="bg-cobalt-deep text-white">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Logo light href="/app" />
          <nav className="flex flex-wrap gap-1" aria-label="Main">
            {links.map((l) => <Link key={l.href} href={l.href} className="rounded-md px-3 py-2 text-[15px] text-white/90 hover:bg-white/10 hover:text-white">{l.label}</Link>)}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden text-white/80 sm:inline">{user.name} · {user.practiceName}</span>
            <form action={logout}><button className="rounded-md px-3 py-2 hover:bg-white/10">Sign out</button></form>
          </div>
        </div>
        {!user.mfaEnabled && <div className="bg-stamp/90 px-4 py-1.5 text-center text-sm"><a className="underline" href="/security">Turn on two-factor sign-in</a> to protect patient information.</div>}
      </header>
      <main className="mx-auto max-w-[1240px] px-4 py-8">{children}</main>
    </div>
  );
}
