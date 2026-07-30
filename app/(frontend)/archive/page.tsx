import type { Metadata } from "next";
import Link from "next/link";
import { getArticles, getGalleries } from "@/lib/content";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Archive",
  description: "A chronological archive of every published collection and essay.",
  alternates: { canonical: "/archive" },
};

export const dynamic = "force-dynamic";

export default async function ArchivePage() {
  const [articles, galleries] = await Promise.all([getArticles(), getGalleries()]);
  const entries = [
    ...articles.map((article) => ({
      title: article.title,
      date: article.published,
      href: `/writing/${article.slug}`,
      kind: "Essay",
    })),
    ...galleries.map((gallery) => ({
      title: gallery.title,
      date: gallery.published,
      href: `/photography/${gallery.slug}`,
      kind: "Collection",
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const years = Map.groupBy(entries, (entry) => entry.date.slice(0, 4));

  return (
    <>
      <header className="page-intro page-intro--archive">
        <p className="eyebrow">Everything, in order</p>
        <h1>Archive</h1>
      </header>

      <div className="archive">
        {[...years.entries()].map(([year, yearEntries]) => (
          <section className="archive-year" key={year} aria-labelledby={`year-${year}`}>
            <h2 id={`year-${year}`}>{year}</h2>
            <ol>
              {yearEntries.map((entry) => (
                <li key={entry.href}>
                  <p>{entry.kind}</p>
                  <h3>
                    <Link href={entry.href}>{entry.title}</Link>
                  </h3>
                  <time dateTime={entry.date}>{formatDate(entry.date, true)}</time>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}
