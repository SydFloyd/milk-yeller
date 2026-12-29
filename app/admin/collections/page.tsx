import { Entries } from "@/components/admin/entries";

export const dynamic = "force-dynamic";

export default function Page() {
  return <Entries kind="collections" />;
}
