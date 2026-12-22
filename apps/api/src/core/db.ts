import pg from "pg";
import { env } from "../config/env.js";

export const pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 10 });

export type Db = pg.PoolClient | pg.Pool;

export const query = <T extends pg.QueryResultRow = pg.QueryResultRow>(text: string, params: unknown[] = [], db: Db = pool) =>
  db.query<T>(text, params);

/** Runs `fn` in a transaction: commits if it returns, rolls back if it throws. */
export async function tx<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("begin");
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Runs `fn` in a transaction as the `authenticated` database role with the
 * user's id in the JWT claims, so row-level security applies exactly as it
 * would for a direct Supabase client. Use for every query on user-owned rows.
 */
export function asUser<T>(userId: string, fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  return tx(async (client) => {
    await client.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: userId, role: "authenticated" })]);
    await client.query("set local role authenticated");
    return fn(client);
  });
}
