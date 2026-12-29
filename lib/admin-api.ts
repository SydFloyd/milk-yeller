import { sessionName, verifySession } from "./admin-auth";

export class AdminError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

export function parseId(id: string) {
  if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647) {
    throw new AdminError("Invalid record number.");
  }
  return Number(id);
}

export async function jsonBody(request: Request) {
  try {
    const data: unknown = await request.json();
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {
    // Invalid request body.
  }
  throw new AdminError("Expected a JSON object.");
}

function errorResponse(message: string, status: number) {
  return Response.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function adminApi(
  request: Request,
  action: () => Promise<Response>,
  login = false,
) {
  try {
    if (!login) {
      const cookie = request.headers
        .get("cookie")
        ?.split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith(sessionName + "="));
      if (!verifySession(cookie?.slice(sessionName.length + 1))) {
        return errorResponse("Sign in to continue.", 401);
      }
    }
    if (
      request.method !== "GET" &&
      request.method !== "HEAD" &&
      request.headers.get("origin") !== new URL(request.url).origin
    ) {
      return errorResponse("A same-origin request is required.", 403);
    }
    const response = await action();
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (error instanceof AdminError) return errorResponse(error.message, error.status);
    if (error && typeof error === "object" && "code" in error) {
      if (error.code === "23505")
        return errorResponse("That slug or filename is already taken.", 409);
      if (error.code === "23503")
        return errorResponse("An image is missing or still in use.", 409);
    }
    return errorResponse("The request could not be completed. Please try again.", 500);
  }
}
