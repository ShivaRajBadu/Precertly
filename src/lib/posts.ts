export type Post = {
  slug: string;
  title: string;
  description: string;
  updated: string;
  body: string[];
};

/**
 * Published articles for /blog/<slug>. Empty until Content ships the first post; adding
 * an entry here is all that is needed for it to render at its own indexable,
 * self-canonical URL and to be picked up by the blog index.
 */
export const POSTS: Post[] = [];

export const getPost = (slug: string) => POSTS.find((p) => p.slug === slug);
