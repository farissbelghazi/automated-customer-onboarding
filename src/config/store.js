import path from "node:path";
import { fileURLToPath } from "node:url";
import { FileStore } from "../repositories/fileStore.js";
import { PostgresStore } from "../repositories/postgresStore.js";
import { SQLiteStore } from "../repositories/sqliteStore.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.join(__dirname, "..", "..");

export async function createStore() {
  const backend = (process.env.STORE_BACKEND ?? "file").toLowerCase();

  if (backend === "postgres") {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is required when STORE_BACKEND=postgres");
    }

    const { Pool } = await import("pg");
    const pool = new Pool({
      connectionString,
      ssl: process.env.PGSSLMODE === "disable" ? false : { rejectUnauthorized: false }
    });
    return PostgresStore.create(pool);
  }

  if (backend === "sqlite") {
    const sqlitePath = process.env.SQLITE_PATH ?? path.join(projectRoot, "data", "onboarding.db");
    return new SQLiteStore(sqlitePath);
  }

  const filePath = process.env.FILE_STORE_PATH ?? path.join(projectRoot, "data", "store.json");
  return new FileStore(filePath);
}
