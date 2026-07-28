import Link from "next/link";
import { siteConfig } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="wordmark" href="/" aria-label="Milk Yeller, home">
        <span>milk</span>
        <i aria-hidden="true" />
        <span>yeller</span>
      </Link>

      <nav aria-label="Primary navigation">
        <ul className="nav-list">
          {siteConfig.nav.map((item) => (
            <li key={item.href}>
              <Link href={item.href}>{item.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
