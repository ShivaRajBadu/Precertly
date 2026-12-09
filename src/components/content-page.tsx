import Link from "next/link";
import { Logo } from "./logo";
import { absoluteUrl } from "@/lib/site";

export type Crumb = { name: string; path: string };

/**
 * The indexable content template: a visible breadcrumb trail plus a page-specific,
 * multi-item BreadcrumbList JSON-LD. New content pages use this (with `contentMetadata`
 * in their `metadata`), never the app/legal `noindex` layout.
 */
export function ContentPage({
  eyebrow,
  title,
  lede,
  trail,
  children,
}: {
  eyebrow?: string;
  title: string;
  lede?: string;
  trail: Crumb[];
  children?: React.ReactNode;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((crumb, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Logo />
      <nav aria-label="Breadcrumb" className="mt-6 text-sm text-mute">
        <ol className="flex flex-wrap items-center gap-2">
          {trail.map((crumb, i) => (
            <li key={crumb.path} className="flex items-center gap-2">
              {i < trail.length - 1 ? (
                <>
                  <Link className="text-cobalt underline" href={crumb.path}>
                    {crumb.name}
                  </Link>
                  <span aria-hidden="true">/</span>
                </>
              ) : (
                <span aria-current="page">{crumb.name}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      {eyebrow && <p className="mt-8 text-sm font-semibold uppercase tracking-[.16em] text-cobalt">{eyebrow}</p>}
      <h1 className="mt-2 text-4xl font-extrabold">{title}</h1>
      {lede && <p className="mt-4 text-lg text-mute">{lede}</p>}
      <div className="mt-8 space-y-4 text-[17px] leading-relaxed">{children}</div>
    </main>
  );
}
