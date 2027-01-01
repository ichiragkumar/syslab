import { storage } from "../apps/api/storage";
const db = await storage(
  ".systemlab/history.db",
  process.env.SYSTEMLAB_DATABASE_URL,
);
await db.close();
console.log(
  "History schema initialized in " +
    (process.env.SYSTEMLAB_DATABASE_URL ? "PostgreSQL" : "local SQLite"),
);
