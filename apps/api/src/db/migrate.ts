/** Applies db/migrations/*.sql in name order, once each, inside a transaction. */
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { pool, tx } from "../core/db.js";

const dir = fileURLToPath(new URL("../../db/migrations/", import.meta.url));

export async function migrate(log: (msg: string) => void = console.log) {
  await pool.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await pool.query<{ name: string }>("select name from schema_migrations")).rows.map((r) => r.name));
  for (const name of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(name)) continue;
    await tx(async (client) => {
      await client.query(readFileSync(dir + name, "utf8"));
      await client.query("insert into schema_migrations (name) values ($1)", [name]);
    });
    log(`migration applied: ${name}`);
  }
}

// Allow `pnpm migrate` from the command line.
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop()!)) {
  migrate().then(() => pool.end()).catch((e) => { console.error(e); process.exit(1); });
}
