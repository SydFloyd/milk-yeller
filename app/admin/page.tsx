import Link from "next/link";
import { Frame, sections } from "@/components/admin/frame";
import { requireAdmin } from "@/lib/admin-page";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  await requireAdmin();
  const [counts] = await query<Record<keyof typeof sections, number>>(
    `SELECT (SELECT count(*)::integer FROM articles) AS articles,
     (SELECT count(*)::integer FROM photo_collections) AS collections,
     (SELECT count(*)::integer FROM media) AS media`,
  );
  return (
    <Frame title="Overview">
      <div className="shelves">
        {(Object.keys(sections) as Array<keyof typeof sections>).map((key) => (
          <Link href={`/admin/${key}`} prefetch={false} key={key}>
            <span>
              {sections[key]} <span aria-hidden>→</span>
            </span>
            <strong>{counts[key]}</strong>
          </Link>
        ))}
      </div>
    </Frame>
  );
}
