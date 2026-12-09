import type { MetadataRoute } from "next";
import { absoluteUrl, PUBLIC_ROUTES } from "@/lib/site";

/**
 * Generated sitemap (replaces the old hand-edited public/sitemap.xml). Lists the
 * indexable URL set from PUBLIC_ROUTES with a <lastmod> per entry, so a new page
 * appears here without editing XML by hand.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_ROUTES.map((route) => ({
    url: absoluteUrl(route.path),
    lastModified: route.lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
