import { AdminError, adminApi, jsonBody } from "@/lib/admin-api";
import { authenticate, sessionCookie } from "@/lib/admin-auth";

export function POST(request: Request) {
  return adminApi(
    request,
    async () => {
      const json = request.headers.get("content-type")?.includes("application/json");
      const data = json
        ? await jsonBody(request)
        : Object.fromEntries(await request.formData());
      const { email, password } = data as { email?: unknown; password?: unknown };
      const id =
        typeof email === "string" &&
        email.trim() &&
        typeof password === "string" &&
        password
          ? await authenticate(email, password)
          : null;
      if (!id) {
        if (json)
          throw new AdminError(
            "Sign-in failed. Check your credentials or try again later.",
            401,
          );
        return new Response(null, {
          status: 303,
          headers: { Location: "/admin/login?error=1" },
        });
      }
      const headers = { "Set-Cookie": sessionCookie(id) };
      return json
        ? Response.json({ ok: true }, { headers })
        : new Response(null, {
            status: 303,
            headers: { ...headers, Location: "/admin" },
          });
    },
    true,
  );
}
