import { entryRoutes } from "@/lib/entry-routes";
const routes = entryRoutes("collections");
export const GET = routes.list;
export const POST = routes.create;
