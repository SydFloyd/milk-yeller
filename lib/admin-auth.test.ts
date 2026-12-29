import { pbkdf2Sync, randomBytes } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { adminApi } from "./admin-api";
import {
  authenticate,
  createSession,
  sessionCookie,
  verifyPassword,
  verifySession,
} from "./admin-auth";
import { requestContext } from "./request-context";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("./db", () => ({
  withTransaction: (run: (client: unknown) => unknown) => run({ query }),
}));

afterEach(() => {
  vi.useRealTimers();
  query.mockReset();
});

function legacyAccount() {
  const password = randomBytes(14).toString("hex");
  const salt = randomBytes(32).toString("hex");
  const hash = pbkdf2Sync(password, salt, 25000, 512, "sha256").toString("hex");
  return { password, user: { id: 3, salt, hash, locked: false } };
}
function signed<T>(fn: () => T) {
  return requestContext.run(
    { env: { SESSION_SECRET: randomBytes(32).toString("hex") } },
    fn,
  );
}

describe("admin access", () => {
  it("matches Payload's hex-encoded salt string and 512-byte PBKDF2 digest", async () => {
    const {
      password,
      user: { salt, hash },
    } = legacyAccount();
    expect(await verifyPassword(password, salt, hash)).toBe(true);
    expect(await verifyPassword(password + "x", salt, hash)).toBe(false);
    expect(await verifyPassword(password, salt, hash.slice(2))).toBe(false);
  });
  it("honors a lock before checking the password", async () => {
    query.mockResolvedValueOnce({ rows: [{ locked: true }] });
    expect(await authenticate("user@example.org", "invalid")).toBeNull();
    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0][0]).toContain(
      "login_attempts >= 5 AND lock_until > NOW()",
    );
  });
  it("serializes attempts, sets a ten-minute lock on the fifth failure, and resets on success", async () => {
    const { password, user } = legacyAccount();
    query.mockResolvedValue({ rows: [user] });
    expect(await authenticate("USER@example.org", "invalid")).toBeNull();
    expect(query.mock.calls[0][0]).toContain("FOR UPDATE");
    expect(query.mock.calls[0][1]).toEqual(["user@example.org"]);
    expect(query.mock.calls[1][0]).toContain(
      "WHEN login_attempts >= 4 THEN NOW() + interval '10 minutes'",
    );
    expect(await authenticate("user@example.org", password)).toBe(3);
    expect(query.mock.calls[3][0]).toContain("login_attempts = 0, lock_until = NULL");
  });
  it("rejects modified and expired sessions and signs with the legacy fallback", () => {
    vi.useFakeTimers();
    requestContext.run(
      { env: { SESSION_SECRET: "", PAYLOAD_SECRET: randomBytes(32).toString("hex") } },
      () => {
        const cookie = sessionCookie(42);
        expect(cookie).toMatch(
          /^milk_yeller_session=.*; Path=\/; Max-Age=28800; HttpOnly; SameSite=Lax/,
        );
        const token = cookie.split(";")[0].split("=")[1];
        expect(verifySession(token)).toBe(42);
        expect(verifySession(token.replace(/^42/, "43"))).toBeNull();
        expect(verifySession(token + "x")).toBeNull();
        expect(
          verifySession(token.slice(0, -1) + (token.endsWith("a") ? "b" : "a")),
        ).toBeNull();
        vi.advanceTimersByTime(8 * 3600 * 1000);
        expect(verifySession(token)).toBeNull();
        expect(sessionCookie()).toContain("Max-Age=0");
      },
    );
  });
  it("refuses unsigned, missing-origin and cross-origin admin mutations", () =>
    signed(async () => {
      const url = "https://milk-yeller.com/api/admin/articles";
      const cookie = "milk_yeller_session=" + createSession(1);
      const action = vi.fn(async () => Response.json({ ok: true }));
      const send = (headers: Record<string, string>) =>
        adminApi(new Request(url, { method: "POST", headers }), action);
      expect((await send({})).status).toBe(401);
      expect((await send({ cookie })).status).toBe(403);
      expect((await send({ cookie, origin: "https://other.example" })).status).toBe(403);
      expect((await send({ cookie, origin: "https://milk-yeller.com" })).status).toBe(
        200,
      );
      expect(action).toHaveBeenCalledTimes(1);
    }));
});
