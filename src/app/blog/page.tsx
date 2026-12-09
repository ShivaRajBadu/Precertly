import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/content-page";
import { contentMetadata } from "@/lib/seo";
import { POSTS } from "@/lib/posts";

export const metadata: Metadata = contentMetadata({
  title: "Blog",
  description:
    "Sourced notes on prior authorization for independent orthopedic, spine, pain and wound-care practices: the CMS-0057-F rules, the cost and burden, and how Precertly's human-in-the-loop workflow fits.",
  path: "/blog",
});

export default function BlogIndexPage() {
  return (
    <ContentPage
      eyebrow="Precertly blog"
      title="Prior authorization, explained for independent practices"
      lede="Short, sourced notes on the prior-auth rules, the cost and the workflow, written for independent orthopedic, spine, pain and wound-care practices with 2 to 20 providers."
      trail={[
        { name: "Home", path: "/" },
        { name: "Blog", path: "/blog" },
      ]}
    >
      {POSTS.length === 0 ? (
        <p className="text-mute">
          Articles are on the way. In the meantime,{" "}
          <Link className="text-cobalt underline" href="/signup">
            start a free 30-day pilot
          </Link>
          .
        </p>
      ) : (
        <ul className="space-y-4">
          {POSTS.map((post) => (
            <li key={post.slug}>
              <Link className="text-cobalt underline" href={`/blog/${post.slug}`}>
                {post.title}
              </Link>
              <p className="muted mt-1">{post.description}</p>
            </li>
          ))}
        </ul>
      )}
    </ContentPage>
  );
}
