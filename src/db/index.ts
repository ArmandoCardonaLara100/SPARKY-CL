import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import * as schema from "./schema";
import path from "path";
import fs from "fs";

// Resolve DB path relative to this file's directory, falling back to cwd().
// Using __dirname makes the path stable regardless of where Next.js sets cwd.
const DB_FILENAME = "sparky.db";
const candidatePaths = [
  path.join(process.cwd(), DB_FILENAME),
  path.join(path.resolve(__dirname, "../../../../"), DB_FILENAME), // project root from src/db/
];

// Use the first path where the file already exists, or default to cwd path
const dbPath = candidatePaths.find((p) => fs.existsSync(p)) ?? candidatePaths[0];

const sqlite = new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

export const db = drizzle(sqlite, { schema });
export { sqlite };
