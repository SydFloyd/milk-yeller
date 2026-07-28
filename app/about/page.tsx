import type { Metadata } from "next";
import { ArrowLink } from "@/components/arrow-link";

export const metadata: Metadata = {
  title: "About",
  description: "About Milk Yeller, a home for photography and writing.",
  alternates: { canonical: "/about" },
};

export const dynamic = "force-static";

export default function AboutPage() {
  return (
    <article className="about-page">
      <header className="page-intro page-intro--about">
        <p className="eyebrow">About</p>
        <h1>A place to keep looking.</h1>
      </header>

      <div className="about-grid">
        <div className="about-lede">
          <p>
            Milk Yeller is a home for photographs and essays about place, attention,
            memory, and the ordinary details that gather meaning over time.
          </p>
        </div>
        <div className="prose about-copy">
          <p>
            The work here moves between individual pictures, longer photographic
            sequences, field notes, and essays. Some entries begin with an image; others
            begin with a sentence. They meet in the same practice of returning to what
            first seemed familiar.
          </p>
          <p>
            This first edition includes clearly labeled sample work so the site can be
            read and tested before personal material is added. The photographs are
            generated placeholders, not presented as documentary work. Every sample entry
            can be replaced by editing a Markdown file.
          </p>
          <p>
            The site is intentionally quiet: no comments, tracking wall, accounts, or
            algorithmic feed—just the work in an order chosen by its author.
          </p>
          <ArrowLink href="/archive">Browse the archive</ArrowLink>
        </div>
      </div>
    </article>
  );
}
