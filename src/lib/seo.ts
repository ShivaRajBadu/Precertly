import type { Metadata } from "next";
import { absoluteUrl, SITE_URL, SOCIAL_IMAGE_PATH } from "./site";

const SOCIAL_IMAGE_URL = `${SITE_URL}${SOCIAL_IMAGE_PATH}`;

/**
 * Metadata for an indexable content page: a self-referencing canonical, index/follow
 * robots, and the shared social-preview card. Content pages use this template — they
 * must never inherit the app/legal `noindex, nofollow` layout.
 */
export function contentMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const url = absoluteUrl(path);
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      siteName: "Precertly",
      title,
      description,
      url,
      images: [{ url: SOCIAL_IMAGE_URL, width: 1200, height: 630, alt: "Precertly" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [SOCIAL_IMAGE_URL],
    },
  };
}
