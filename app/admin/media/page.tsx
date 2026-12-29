import { Frame } from "@/components/admin/frame";
import { MediaLibrary } from "@/components/admin/media-library";
import { listMedia } from "@/lib/admin-media";
import { requireAdmin } from "@/lib/admin-page";

export const dynamic = "force-dynamic";

export default async function MediaPage() {
  await requireAdmin();
  const media = await listMedia();
  return (
    <Frame title="Media library" section="media">
      <MediaLibrary media={media} />
    </Frame>
  );
}
