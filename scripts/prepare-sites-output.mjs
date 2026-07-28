import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";

const root = process.cwd();
const source = path.join(root, ".openai", "hosting.json");
const metadataDirectory = path.join(root, "dist", ".openai");
const destination = path.join(metadataDirectory, "hosting.json");
const clientDirectory = path.join(root, "dist", "client");
const site = {
  name: "milk yeller",
  description:
    "Photographs and essays about place, attention, and the ordinary details that stay with us.",
  url: "https://milk-yeller.com",
};

function escapeXml(value) {
  return String(value).replace(/[<>&'"]/g, (character) => {
    const entities = {
      "<": "&lt;",
      ">": "&gt;",
      "&": "&amp;",
      "'": "&apos;",
      '"': "&quot;",
    };

    return entities[character];
  });
}

async function readPublishedEntries(directoryName) {
  const directory = path.join(root, "content", directoryName);
  const files = (await readdir(directory)).filter((file) => file.endsWith(".mdx"));
  const entries = await Promise.all(
    files.map(async (file) => {
      const sourceText = await readFile(path.join(directory, file), "utf8");
      const { data } = matter(sourceText);

      if (data.draft === true) return null;
      if (!data.title || !data.description || !data.published) {
        throw new Error(`Missing required feed metadata in ${directoryName}/${file}.`);
      }

      return {
        slug: path.basename(file, ".mdx"),
        title: String(data.title),
        description: String(data.description),
        published: String(data.published),
        updated: data.updated ? String(data.updated) : undefined,
      };
    }),
  );

  return entries
    .filter(Boolean)
    .sort((left, right) => right.published.localeCompare(left.published));
}

function isoDate(value) {
  return new Date(`${value}T00:00:00Z`).toISOString();
}

await mkdir(metadataDirectory, { recursive: true });
await copyFile(source, destination);

const [articles, galleries] = await Promise.all([
  readPublishedEntries("writing"),
  readPublishedEntries("photography"),
]);
const latestPublished = [...articles, ...galleries]
  .map((entry) => entry.updated ?? entry.published)
  .sort()
  .at(-1);

const rssItems = articles
  .map(
    (article) => `    <item>
      <title>${escapeXml(article.title)}</title>
      <description>${escapeXml(article.description)}</description>
      <link>${site.url}/writing/${article.slug}</link>
      <guid isPermaLink="true">${site.url}/writing/${article.slug}</guid>
      <pubDate>${new Date(`${article.published}T00:00:00Z`).toUTCString()}</pubDate>
    </item>`,
  )
  .join("\n");

const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(site.name)}</title>
    <description>${escapeXml(site.description)}</description>
    <link>${site.url}</link>
    <language>en-us</language>
${rssItems}
  </channel>
</rss>
`;

const fixedRoutes = ["", "/photography", "/writing", "/about", "/archive"].map(
  (route) => ({
    url: `${site.url}${route}`,
    lastModified: latestPublished,
  }),
);
const writingRoutes = articles.map((article) => ({
  url: `${site.url}/writing/${article.slug}`,
  lastModified: article.updated ?? article.published,
}));
const galleryRoutes = galleries.map((gallery) => ({
  url: `${site.url}/photography/${gallery.slug}`,
  lastModified: gallery.updated ?? gallery.published,
}));
const sitemapEntries = [...fixedRoutes, ...writingRoutes, ...galleryRoutes]
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(entry.url)}</loc>
    <lastmod>${isoDate(entry.lastModified)}</lastmod>
  </url>`,
  )
  .join("\n");
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries}
</urlset>
`;

await Promise.all([
  writeFile(path.join(clientDirectory, "rss.xml"), rss, "utf8"),
  writeFile(path.join(clientDirectory, "sitemap.xml"), sitemap, "utf8"),
  writeFile(
    path.join(clientDirectory, "robots.txt"),
    `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`,
    "utf8",
  ),
  writeFile(
    path.join(clientDirectory, "manifest.webmanifest"),
    `${JSON.stringify(
      {
        name: "Milk Yeller",
        short_name: "Milk Yeller",
        description: "A quiet portfolio and journal for photography and writing.",
        start_url: "/",
        display: "standalone",
        background_color: "#f3f0e8",
        theme_color: "#f3f0e8",
      },
      null,
      2,
    )}\n`,
    "utf8",
  ),
]);

console.log("Prepared the Sites metadata and static feeds in dist/.");
