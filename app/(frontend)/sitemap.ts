import type { MetadataRoute } from "next";
import { getArticles, getGalleries } from "@/lib/content";
import { siteConfig } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, galleries] = await Promise.all([getArticles(), getGalleries()]);
  const fixedRoutes = ["", "/photography", "/writing", "/about", "/archive"].map(
    (route) => ({
      url: `${siteConfig.url}${route}`,
      lastModified: new Date(),
    }),
  );

  const writingRoutes = articles.map((article) => ({
    url: `${siteConfig.url}/writing/${article.slug}`,
    lastModified: new Date(`${article.updated ?? article.published}T00:00:00Z`),
  }));

  const galleryRoutes = galleries.map((gallery) => ({
    url: `${siteConfig.url}/photography/${gallery.slug}`,
    lastModified: new Date(`${gallery.updated ?? gallery.published}T00:00:00Z`),
  }));

  return [...fixedRoutes, ...writingRoutes, ...galleryRoutes];
}
