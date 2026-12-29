import { adminApi } from "@/lib/admin-api";
import { sessionCookie } from "@/lib/admin-auth";

export function POST(request: Request) {
  return adminApi(
    request,
    async () =>
      new Response(null, {
        status: 303,
        headers: { Location: "/admin/login", "Set-Cookie": sessionCookie() },
      }),
  );
}
