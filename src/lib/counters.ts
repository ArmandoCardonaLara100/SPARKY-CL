import { db, sqlite } from "@/db";
import { counters } from "@/db/schema";
import { eq } from "drizzle-orm";

type CounterName = "client_number" | "ticket_seq" | "bill_seq";

export function getNextCounterSync(name: CounterName): number {
  sqlite
    .prepare(
      `INSERT INTO counters (name, value) VALUES (?, 1)
       ON CONFLICT(name) DO UPDATE SET value = value + 1`
    )
    .run(name);

  const row = sqlite.prepare("SELECT value FROM counters WHERE name = ?").get(name) as
    | { value: number }
    | undefined;
  return row!.value;
}
