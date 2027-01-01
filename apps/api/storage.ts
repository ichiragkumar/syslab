import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import pg from "pg";
import type { Run } from "../../packages/contracts/index";

export interface Store {
  load(): Promise<Run[]>;
  save(run: Run): Promise<void>;
  remove(id: string): Promise<void>;
  close(): Promise<void>;
}
export async function storage(file: string, url?: string): Promise<Store> {
  if (url) {
    const pool = new pg.Pool({
      connectionString: url,
      max: 2,
      connectionTimeoutMillis: 3000,
    });
    const db = drizzle(pool);
    await db.execute(
      sql`create table if not exists systemlab_runs (id uuid primary key, snapshot jsonb not null)`,
    );
    return {
      async load() {
        return (
          await db.execute(
            sql`select snapshot from systemlab_runs order by snapshot->>'startedAt' desc`,
          )
        ).rows.map((r) => r.snapshot as Run);
      },
      async save(run) {
        await db.execute(
          sql`insert into systemlab_runs values (${run.id},${JSON.stringify(run)}::jsonb) on conflict(id) do update set snapshot=excluded.snapshot`,
        );
      },
      async remove(id) {
        await db.execute(sql`delete from systemlab_runs where id=${id}`);
      },
      async close() {
        await pool.end();
      },
    };
  }
  if (file !== ":memory:")
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  db.exec(
    "CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY, snapshot TEXT NOT NULL)",
  );
  const write = db.prepare("INSERT OR REPLACE INTO runs VALUES (?,?)");
  return {
    async load() {
      return db
        .prepare("SELECT snapshot FROM runs ORDER BY rowid DESC")
        .all()
        .map((r) => JSON.parse(String(r.snapshot)) as Run);
    },
    async save(run) {
      write.run(run.id, JSON.stringify(run));
    },
    async remove(id) {
      db.prepare("DELETE FROM runs WHERE id=?").run(id);
    },
    async close() {
      db.close();
    },
  };
}
