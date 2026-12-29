import { Pool, type PoolClient, type QueryResultRow } from "@neondatabase/serverless";
import { requestContext, setting } from "./request-context";

function createPool() {
  const connectionString = setting("DATABASE_URL");
  if (!connectionString) throw new Error("Database is not configured.");
  if (process.env.NODE_ENV === "production") {
    const url = URL.parse(connectionString);
    if (url?.username !== "milk_yeller_runtime") {
      throw new Error("The production database requires the milk_yeller_runtime role.");
    }
  }
  return new Pool({ connectionString, max: 3, connectionTimeoutMillis: 10000 });
}

let fallback: Pool | undefined;
function getPool() {
  const context = requestContext.getStore();
  if (!context) return (fallback ??= createPool());
  return (context.pool ??= createPool());
}

export async function query<Row extends QueryResultRow>(
  sql: string,
  params: unknown[] = [],
) {
  const result = await getPool().query<Row>(sql, params);
  return result.rows;
}

export async function withTransaction<T>(run: (client: PoolClient) => Promise<T>) {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
