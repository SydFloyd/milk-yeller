import { adminApi } from "@/lib/admin-api";
import { listMedia, uploadMedia } from "@/lib/admin-media";

export function GET(request: Request) {
  return adminApi(request, async () => Response.json(await listMedia()));
}

export function POST(request: Request) {
  return adminApi(request, async () =>
    Response.json(await uploadMedia(request), { status: 201 }),
  );
}
