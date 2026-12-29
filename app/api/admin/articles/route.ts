import { entryRoutes } from "@/lib/entry-routes";
const routes = entryRoutes("articles");
export const GET = routes.list;
export const POST = routes.create;
