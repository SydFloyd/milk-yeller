import Link from "next/link";
import { notFound } from "next/navigation";
import { getEntry, listEntries, type Kind } from "@/lib/admin-entries";
import { listMedia } from "@/lib/admin-media";
import { requireAdmin } from "@/lib/admin-page";
import { formatDate } from "@/lib/format";
import { EntryEditor } from "./entry-editor";
import { Frame, sections } from "./frame";

const singular = { articles: "article", collections: "collection" };

export async function Entries({ kind }: { kind: Kind }) {
  await requireAdmin();
  const entries = await listEntries(kind);
  return (
    <Frame
      section={kind}
      title={sections[kind]}
      action={
        <Link className="button primary" href={`/admin/${kind}/new`} prefetch={false}>
          New {singular[kind]}
        </Link>
      }
    >
      {!entries.length && <p>No {sections[kind].toLowerCase()} yet.</p>}
      {entries.map((entry) => (
        <Link
          key={entry.id}
          className="entry"
          href={`/admin/${kind}/${entry.id}`}
          prefetch={false}
        >
          <span>{entry.title || "Untitled"}</span>
          <div className="tools">
            {entry.featured && <small>Featured</small>}
            {entry.sample && <small>Sample</small>}
            <small className={`badge ${entry._status}`}>{entry._status || "draft"}</small>
          </div>
          <small>
            {entry.published_at
              ? formatDate(entry.published_at.toISOString().slice(0, 10))
              : "Undated"}
          </small>
        </Link>
      ))}
    </Frame>
  );
}

export async function EditorPage({ kind, id }: { kind: Kind; id?: string }) {
  await requireAdmin();
  if (id && (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647)) notFound();
  const [entry, media] = await Promise.all([
    id ? getEntry(kind, Number(id)) : undefined,
    listMedia(),
  ]);
  if (id && !entry) notFound();
  return (
    <Frame
      section={kind}
      title={`${id ? "Edit" : "New"} ${singular[kind]}`}
      action={
        <Link href={`/admin/${kind}`} prefetch={false}>
          All {sections[kind].toLowerCase()} →
        </Link>
      }
    >
      <EntryEditor
        key={id || "new"}
        kind={kind}
        entry={entry}
        media={media.map(({ id, url, filename, alt }) => ({ id, url, filename, alt }))}
      />
    </Frame>
  );
}
