import { ArrowLink } from "@/components/arrow-link";

export default function NotFound() {
  return (
    <section className="not-found">
      <p className="eyebrow">404</p>
      <h1>Nothing here, for now.</h1>
      <p>The page may have moved, or the path may have changed.</p>
      <ArrowLink href="/">Return home</ArrowLink>
    </section>
  );
}
