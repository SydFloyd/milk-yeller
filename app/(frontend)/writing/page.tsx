import type { Metadata } from "next";
import Link from "next/link";
import { formatDate, readingTime } from "@/lib/format";
import { getArticles } from "@/lib/content";

export const metadata: Metadata = {
  title: "Writing",
  description: "Essays and field notes about photography, place, and attention.",
  alternates: { canonical: "/writing" },
};

export const dynamic = "force-dynamic";

export default async function WritingPage() {
  const articles = await getArticles();

  return (
    <>
      <header className="page-intro">
        <p className="eyebrow">Essays &amp; field notes</p>
        <h1>Writing</h1>
        <p>
          Notes on making pictures, paying attention, and the places that become different
          when seen again.
        </p>
      </header>

      <div className="writing-index">
        {articles.map((article) => (
          <article className="writing-index__entry" key={article.slug}>
            <div className="writing-index__meta">
              <time dateTime={article.published}>{formatDate(article.published)}</time>
              <span>{readingTime(article.bodyText)} min read</span>
              {article.sample && <span>Sample essay</span>}
            </div>
            <div>
              <h2>
                <Link href={`/writing/${article.slug}`}>{article.title}</Link>
              </h2>
              <p>{article.description}</p>
              {article.tags.length > 0 && (
                <ul className="tag-list" aria-label="Topics">
                  {article.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              )}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
