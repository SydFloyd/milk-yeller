import { AdminError, adminApi, jsonBody, parseId } from "./admin-api";
import {
  deleteEntry,
  getEntry,
  type Kind,
  listEntries,
  saveEntry,
} from "./admin-entries";

type Context = { params: Promise<{ id: string }> };

export function entryRoutes(kind: Kind) {
  return {
    list: (request: Request) =>
      adminApi(request, async () => Response.json(await listEntries(kind))),
    create: (request: Request) =>
      adminApi(request, async () =>
        Response.json(await saveEntry(kind, await jsonBody(request)), { status: 201 }),
      ),
    read: (request: Request, { params }: Context) =>
      adminApi(request, async () => {
        const value = await getEntry(kind, parseId((await params).id));
        if (!value) throw new AdminError("Entry not found.", 404);
        return Response.json(value);
      }),
    update: (request: Request, { params }: Context) =>
      adminApi(request, async () =>
        Response.json(
          await saveEntry(kind, await jsonBody(request), parseId((await params).id)),
        ),
      ),
    remove: (request: Request, { params }: Context) =>
      adminApi(request, async () => {
        await deleteEntry(kind, parseId((await params).id));
        return new Response(null, { status: 204 });
      }),
  };
}
