// Single source of truth for public URLs and the shared brand assets.
export const SITE_URL = "https://www.precertly.site";

/** Raster social-preview card (1200x630) served from /public/brand. */
export const SOCIAL_IMAGE_PATH = "/brand/precertly-social-card.png";
/** Raster brand mark, used where a raster image is required (e.g. schema.org logo). */
export const MARK_RASTER_PATH = "/brand/precertly-mark-512.png";

export type PublicRoute = {
  path: string;
  lastModified: string;
  changeFrequency: "daily" | "weekly" | "monthly" | "yearly";
  priority: number;
};

/**
 * The indexable public routes, in one place. `src/app/sitemap.ts` turns this into
 * /sitemap.xml, so a new page is listed by adding one line here — the XML is never
 * hand-edited. Keep this equal to the indexable URL set (no noindex app/legal pages).
 */
export const PUBLIC_ROUTES: PublicRoute[] = [
  { path: "/", lastModified: "2026-12-09", changeFrequency: "weekly", priority: 1 },
  { path: "/blog", lastModified: "2026-12-09", changeFrequency: "weekly", priority: 0.8 },
];

/** Absolute, canonical-origin URL for a site path. */
export const absoluteUrl = (path: string) =>
  path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`;
