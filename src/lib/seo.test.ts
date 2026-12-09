import { describe, expect, it } from "vitest";
import { contentMetadata } from "./seo";
import sitemap from "../app/sitemap";
import { PUBLIC_ROUTES, SITE_URL } from "./site";

describe("contentMetadata", () => {
  it("emits a self-referencing canonical and index/follow robots", () => {
    const m = contentMetadata({ title: "Blog", description: "d", path: "/blog" });
    expect(m.alternates?.canonical).toBe(`${SITE_URL}/blog`);
    expect(m.robots).toEqual({ index: true, follow: true });
  });

  it("carries the shared social-preview card", () => {
    const m = contentMetadata({ title: "Blog", description: "d", path: "/blog" });
    expect(m.openGraph?.images).toEqual([
      { url: `${SITE_URL}/brand/precertly-social-card.png`, width: 1200, height: 630, alt: "Precertly" },
    ]);
  });
});

describe("sitemap", () => {
  it("lists the homepage and the /blog content home", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toContain(`${SITE_URL}/`);
    expect(urls).toContain(`${SITE_URL}/blog`);
  });

  it("every entry is absolute on the canonical origin and carries a lastmod", () => {
    for (const entry of sitemap()) {
      expect(entry.url.startsWith(`${SITE_URL}/`)).toBe(true);
      expect(entry.lastModified).toBeTruthy();
    }
  });

  it("only lists indexable public routes", () => {
    const noindex = ["/signup", "/login", "/legal/privacy", "/legal/baa", "/legal/terms"];
    const paths = PUBLIC_ROUTES.map((r) => r.path);
    for (const path of noindex) expect(paths).not.toContain(path);
  });
});
