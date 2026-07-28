export function EntryLabel({
  kind,
  sample = false,
}: {
  kind: "Essay" | "Collection";
  sample?: boolean;
}) {
  return <p className="eyebrow">{sample ? `Sample ${kind.toLowerCase()}` : kind}</p>;
}
