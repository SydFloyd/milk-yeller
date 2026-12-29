import { AdminError, adminApi, jsonBody, parseId } from "@/lib/admin-api";
import { deleteMedia, editMedia, listMedia } from "@/lib/admin-media";

type Context = { params: Promise<{ id: string }> };

export function GET(request: Request, { params }: Context) {
  return adminApi(request, async () => {
    const [image] = await listMedia(parseId((await params).id));
    if (!image) throw new AdminError("Image not found.", 404);
    return Response.json(image);
  });
}

export function PATCH(request: Request, { params }: Context) {
  return adminApi(request, async () =>
    Response.json(await editMedia(parseId((await params).id), await jsonBody(request))),
  );
}

export function DELETE(request: Request, { params }: Context) {
  return adminApi(request, async () => {
    await deleteMedia(parseId((await params).id));
    return new Response(null, { status: 204 });
  });
}
