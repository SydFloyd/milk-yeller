import Link from "next/link";
import { siteConfig } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        <span aria-hidden="true">©</span> {new Date().getFullYear()} {siteConfig.name}
      </p>
      <nav aria-label="Footer navigation">
        <Link href="/archive">Archive</Link>
        <Link href="/rss.xml">RSS</Link>
      </nav>
    </footer>
  );
}
