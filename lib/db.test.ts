import { afterEach, describe, expect, it, vi } from "vitest";
import { query, withTransaction } from "./db";
import { withRequestContext } from "./request-context";

const { pool, release, statement, end } = vi.hoisted(() => {
  const release = vi.fn();
  const statement = vi.fn(async (sql: string) => ({ rows: [{ sql }] }));
  const end = vi.fn(async () => {});
  const pool = vi.fn(
    class {
      query = statement;
      end = end;
      connect = async () => {
        return { release, query: statement };
      };
    },
  );
  return { pool, release, statement, end };
});
vi.mock("@neondatabase/serverless", () => ({ Pool: pool }));

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

const dev = { env: { DATABASE_URL: "postgres://developer@example.invalid/test" } };

describe("Neon connection lifecycle", () => {
  it("shares a pool within a request and isolates simultaneous streams", async () => {
    const handle = async () => {
      await query("SELECT 1");
      let count = 0;
      return new Response(
        new ReadableStream({
          async pull(controller) {
            await query("SELECT 2");
            controller.enqueue(Uint8Array.of(++count));
            if (count === 4) controller.close();
          },
        }),
      );
    };
    const responses = await Promise.all([
      withRequestContext(dev, handle),
      withRequestContext(dev, handle),
    ]);
    await Promise.all(responses.map((r) => r.arrayBuffer()));
    expect(pool).toHaveBeenCalledTimes(2);
    expect(end).toHaveBeenCalledTimes(2);
    expect(statement).toHaveBeenCalledTimes(10);
  });
  it("requires the runtime role in production only", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await expect(
      withRequestContext(dev, async () => {
        await query("SELECT 1");
        return new Response(null);
      }),
    ).rejects.toThrow("milk_yeller_runtime");
    expect(pool).not.toHaveBeenCalled();
  });
  it.each([true, false])(
    "releases the client after each transaction (success = %s)",
    async (ok) => {
      const response = withRequestContext(dev, async () => {
        await withTransaction(async (client) => {
          await client.query("SELECT 1");
          if (!ok) throw Error("failed");
        });
        return new Response(null);
      });
      if (ok) await response;
      else await expect(response).rejects.toThrow("failed");
      expect(statement.mock.calls.map((args) => args[0])).toEqual([
        "BEGIN",
        "SELECT 1",
        ok ? "COMMIT" : "ROLLBACK",
      ]);
      expect(release).toHaveBeenCalledOnce();
      expect(end).toHaveBeenCalledOnce();
    },
  );
});
