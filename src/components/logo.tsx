import Link from "next/link";

export function Logo({ light = false, href = "/" }: { light?: boolean; href?: string }) {
  return (
    <Link href={href} className={`flex items-center gap-2 font-display text-[22px] font-extrabold ${light ? "text-white" : "text-ink"}`}>
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
        <rect x="1" y="1" width="24" height="24" rx="6" fill="#e8472b" />
        <path d="M7 13.5l4 4 8-9" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Precertly
    </Link>
  );
}

export function AuthShell({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <main className="grid min-h-screen md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <section className="flex flex-col bg-cobalt px-6 py-8 text-white md:px-12">
        <Logo light />
        <div className="my-auto max-w-md py-10">
          <h1 className="text-4xl font-extrabold md:text-5xl">Prior auth, prepared before lunch.</h1>
          <p className="mt-4 text-lg text-[#dfe4ff]">Precertly reads the chart, matches it to the payer&apos;s criteria and drafts the letter. A clinician signs every submission; nothing is filed, attested or appealed on its own.</p>
          {aside}
        </div>
        <p className="text-sm text-[#c9d0ff]">HIPAA safeguards: encrypted PHI, audit log. A clinician signs every submission; nothing is filed, attested or appealed on its own.</p>
      </section>
      <section className="flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-md">
          <h2 className="mb-6 text-3xl font-extrabold">{title}</h2>
          {children}
        </div>
      </section>
    </main>
  );
}
