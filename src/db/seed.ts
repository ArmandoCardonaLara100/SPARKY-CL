import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import path from "path";

const dbPath = path.join(process.cwd(), "sparky.db");
const sqlite = new Database(dbPath);
sqlite.pragma("foreign_keys = ON");

function seed() {
  const existing = sqlite.prepare("SELECT COUNT(*) as count FROM users").get() as { count: number };
  if (existing.count > 0) {
    console.log("Database already seeded.");
    return;
  }

  sqlite
    .prepare(
      `INSERT OR IGNORE INTO counters (name, value) VALUES ('client_number', 0), ('ticket_seq', 0), ('bill_seq', 0)`
    )
    .run();

  const adminHash = bcrypt.hashSync("Armando123", 10);
  sqlite
    .prepare(
      `INSERT INTO users (username, password_hash, role, display_name) VALUES (?, ?, 'admin', ?)`
    )
    .run("Admin", adminHash, "Administrador");

  const emp1Hash = bcrypt.hashSync("Employee1", 10);
  sqlite
    .prepare(
      `INSERT INTO users (username, password_hash, role, display_name) VALUES (?, ?, 'employee', ?)`
    )
    .run("Employee1", emp1Hash, "Empleado 1");

  sqlite
    .prepare(`INSERT INTO products (name, price) VALUES (?, ?)`)
    .run("Consulta General", 500.0);
  sqlite
    .prepare(`INSERT INTO products (name, price) VALUES (?, ?)`)
    .run("Consulta Especializada", 1200.0);

  console.log("✓ Database seeded successfully.");
  console.log("  Admin: Admin / Armando123");
  console.log("  Employee: Employee1 / Employee1");
}

seed();
sqlite.close();
