import { describe, expect, it, vi } from "vitest";
import worker from "../worker";
import { requestContext } from "./request-context";

vi.mock("vinext/server/fetch-handler", () => ({
  default: {
    fetch: async () =>
      Response.json({ bucket: !!requestContext.getStore()?.mediaBucket }),
  },
}));
const env = {
  MEDIA_BUCKET: { get: vi.fn(), head: vi.fn(), delete: vi.fn(), put: vi.fn() },
};
const context = { waitUntil: vi.fn() };

describe("Worker entry point", () => {
  it("redirects www while keeping the path and query string", async () => {
    const res = await worker.fetch(
      new Request("https://www.milk-yeller.com/writing?year=2026"),
      env,
      context,
    );
    expect(res.status).toBe(308);
    expect(res.headers.get("Location")).toBe("https://milk-yeller.com/writing?year=2026");
  });
  it.each([
    "/admin",
    "/admin/login",
    "/api/health",
    "/api/admin/media",
    "/rss.xml",
    "/sitemap.xml",
  ])("forwards the R2 binding and protects %s", async (path) => {
    const res = await worker.fetch(
      new Request("https://milk-yeller.com" + path),
      env,
      context,
    );
    expect(await res.json()).toEqual({ bucket: true });
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Strict-Transport-Security")).toContain("max-age=31536000");
    expect(res.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(res.headers.get("Permissions-Policy")).toContain("camera=()");
  });
});
