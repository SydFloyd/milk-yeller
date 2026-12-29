import { EditorPage } from "@/components/admin/entries";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <EditorPage kind="articles" id={(await params).id} />;
}
