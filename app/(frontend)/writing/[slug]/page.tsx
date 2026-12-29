import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EntryLabel } from "@/components/entry-label";
import { PhotoImage } from "@/components/photo-image";
import { RenderRichText } from "@/components/render-rich-text";
import { formatDate, readingTime } from "@/lib/format";
import { getArticle } from "@/lib/content";
import { mediaUrl } from "@/lib/media";

type ArticlePageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);

  if (!article) {
    return {};
  }

  return {
    title: article.title,
    description: article.description,
    alternates: { canonical: `/writing/${article.slug}` },
    openGraph: {
      type: "article",
      title: article.title,
      description: article.description,
      publishedTime: article.published,
      modifiedTime: article.updated,
      images: article.cover
        ? [
            {
              url: mediaUrl(article.cover.src),
              width: article.cover.width,
              height: article.cover.height,
              alt: article.cover.alt,
            },
          ]
        : undefined,
    },
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = await getArticle(slug);

  if (!article) {
    notFound();
  }

  return (
    <article className="essay-page">
      <header className="entry-header entry-header--essay">
        <Link className="back-link" href="/writing">
          <span aria-hidden="true">←</span> Writing
        </Link>
        <EntryLabel kind="Essay" sample={article.sample} />
        <h1>{article.title}</h1>
        <p className="entry-dek">{article.description}</p>
        <div className="entry-facts">
          <p>
            <time dateTime={article.published}>{formatDate(article.published)}</time>
          </p>
          <p>{readingTime(article.bodyText)} minute read</p>
        </div>
      </header>

      {article.cover && (
        <figure className="essay-cover">
          <PhotoImage
            src={article.cover.src}
            focalPoint={article.cover.focalPoint}
            alt={article.cover.alt}
            width={article.cover.width}
            height={article.cover.height}
            sizes="(max-width: 720px) 100vw, 86vw"
            priority
          />
        </figure>
      )}

      <div className="prose essay-body">
        <RenderRichText data={article.body} />
      </div>
    </article>
  );
}
