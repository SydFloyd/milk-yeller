import { entryRoutes } from "@/lib/entry-routes";
const routes = entryRoutes("articles");
export const GET = routes.read;
export const PATCH = routes.update;
export const DELETE = routes.remove;
