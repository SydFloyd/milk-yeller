import Link from "next/link";

export const sections = {
  articles: "Articles",
  collections: "Photo collections",
  media: "Media library",
};

export function Frame({
  section,
  title,
  action,
  children,
}: {
  section?: keyof typeof sections;
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="mast">
        <Link className="brand" href="/admin" prefetch={false}>
          milk yeller
        </Link>
        <nav aria-label="Administration">
          {Object.entries(sections).map(([key, label]) => (
            <Link
              key={key}
              href={`/admin/${key}`}
              prefetch={false}
              aria-current={key === section ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="tools">
          <Link href="/" target="_blank" rel="noopener">
            View site ↗
          </Link>
          <form action="/api/admin/logout" method="post">
            <button className="bare">Sign out</button>
          </form>
        </div>
      </header>
      <div className="headline">
        <h1>{title}</h1>
        {action}
      </div>
      {children}
    </>
  );
}
