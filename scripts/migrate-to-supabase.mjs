// One-time migration: sparky.db (SQLite) -> Supabase Postgres.
// Run AFTER applying migrations: node scripts/migrate-to-supabase.mjs
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, "..", ".env.local") });
const dbPath = join(__dirname, "..", "sparky.db");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const sqlite = new Database(dbPath, { readonly: true });

// Known original credentials (passwords can't be recovered from bcrypt hashes).
const KNOWN_PASSWORDS = { Admin: "Armando123", Employee1: "Employee1" };
const FALLBACK_PASSWORD = "Sparky2026!";

const emailForUsername = (u) => `${u.toLowerCase()}@sparky.local`;
const bool = (v) => v === 1 || v === true;
const toIso = (s) => {
  if (!s) return null;
  const d = new Date(s.includes("T") ? s : `${s.replace(" ", "T")}Z`);
  return isNaN(d.getTime()) ? null : d.toISOString();
};

async function insertRows(table, rows) {
  if (rows.length === 0) return;
  const { error } = await supabase.from(table).insert(rows);
  if (error) throw new Error(`${table}: ${error.message}`);
  console.log(`  ${table}: ${rows.length} rows`);
}

async function main() {
  console.log("Migrating sparky.db -> Supabase\n");

  // 1) Users -> auth + profiles
  const userIdMap = new Map(); // old int id -> new uuid
  const users = sqlite.prepare("SELECT * FROM users").all();
  const profileRows = [];
  for (const u of users) {
    const email = emailForUsername(u.username);
    const password = KNOWN_PASSWORDS[u.username] ?? FALLBACK_PASSWORD;

    let userId;
    const { data: created, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username: u.username, display_name: u.display_name },
    });
    if (error) {
      // Likely already created on a previous run — find the existing auth user.
      const { data: list } = await supabase.auth.admin.listUsers({ perPage: 1000 });
      const found = list?.users.find((x) => x.email === email);
      if (!found) throw new Error(`user ${u.username}: ${error.message}`);
      userId = found.id;
    } else {
      userId = created.user.id;
    }
    userIdMap.set(u.id, userId);
    profileRows.push({
      id: userId,
      username: u.username,
      display_name: u.display_name,
      role: u.role,
      is_active: bool(u.is_active),
      created_at: toIso(u.created_at),
      updated_at: toIso(u.updated_at),
    });
  }
  // upsert profiles (id conflict -> update) so reruns are safe
  const { error: pErr } = await supabase.from("profiles").upsert(profileRows);
  if (pErr) throw new Error(`profiles: ${pErr.message}`);
  console.log(`  profiles: ${profileRows.length} rows`);

  // 2) Products
  await insertRows(
    "products",
    sqlite.prepare("SELECT * FROM products").all().map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      is_active: bool(p.is_active),
      created_at: toIso(p.created_at),
      updated_at: toIso(p.updated_at),
    })),
  );

  // 3) Clients
  await insertRows(
    "clients",
    sqlite.prepare("SELECT * FROM clients").all().map((c) => ({
      id: c.id,
      client_number: c.client_number,
      name: c.name,
      location: c.location,
      email: c.email,
      phone: c.phone,
      curp: c.curp,
      codigo_postal: c.codigo_postal,
      regimen_fiscal: c.regimen_fiscal,
      is_deleted: bool(c.is_deleted),
      deleted_at: toIso(c.deleted_at),
      created_at: toIso(c.created_at),
      updated_at: toIso(c.updated_at),
    })),
  );

  // 4) Patients
  await insertRows(
    "patients",
    sqlite.prepare("SELECT * FROM patients").all().map((p) => ({
      id: p.id,
      client_id: p.client_id,
      name: p.name,
      notes: p.notes,
      created_at: toIso(p.created_at),
    })),
  );

  // 5) Tickets
  await insertRows(
    "tickets",
    sqlite.prepare("SELECT * FROM tickets").all().map((t) => ({
      id: t.id,
      ticket_code: t.ticket_code,
      ticket_seq: t.ticket_seq,
      client_id: t.client_id,
      created_by_user_id: userIdMap.get(t.created_by_user_id),
      product_id: t.product_id,
      product_name_snapshot: t.product_name_snapshot,
      product_price_snapshot: t.product_price_snapshot,
      discount_percent: t.discount_percent ?? 0,
      status: t.status,
      notes: t.notes,
      created_at: toIso(t.created_at),
      updated_at: toIso(t.updated_at),
    })),
  );

  // 6) Ticket items
  await insertRows(
    "ticket_items",
    sqlite.prepare("SELECT * FROM ticket_items").all().map((it) => ({
      id: it.id,
      ticket_id: it.ticket_id,
      product_id: it.product_id,
      product_name: it.product_name,
      unit_price: it.unit_price,
      quantity: it.quantity,
      subtotal: it.subtotal,
      created_at: toIso(it.created_at),
    })),
  );

  // 7) Payments
  await insertRows(
    "payments",
    sqlite.prepare("SELECT * FROM payments").all().map((p) => ({
      id: p.id,
      ticket_id: p.ticket_id,
      method: p.method,
      amount: p.amount,
      received_by_user_id: userIdMap.get(p.received_by_user_id),
      paid_at: toIso(p.paid_at),
      paid_date: p.paid_date,
      notes: p.notes,
      created_at: toIso(p.created_at),
    })),
  );

  // 8) Bills
  await insertRows(
    "bills",
    sqlite.prepare("SELECT * FROM bills").all().map((b) => ({
      id: b.id,
      bill_code: b.bill_code,
      bill_seq: b.bill_seq,
      ticket_id: b.ticket_id,
      ticket_code_snapshot: b.ticket_code_snapshot,
      client_id_ref: b.client_id_ref,
      client_name_snapshot: b.client_name_snapshot,
      client_curp_snapshot: b.client_curp_snapshot,
      client_email_snapshot: b.client_email_snapshot,
      client_address_snapshot: b.client_address_snapshot,
      client_regimen_fiscal_snapshot: b.client_regimen_fiscal_snapshot,
      client_codigo_postal_snapshot: b.client_codigo_postal_snapshot,
      product_name_snapshot: b.product_name_snapshot,
      product_price_snapshot: b.product_price_snapshot,
      invoice_issuer_name: b.invoice_issuer_name,
      invoice_receiver_name: b.invoice_receiver_name,
      issuer_name: b.issuer_name,
      issuer_rfc: b.issuer_rfc,
      issuer_address: b.issuer_address,
      issuer_regimen_fiscal: b.issuer_regimen_fiscal,
      issuer_codigo_postal: b.issuer_codigo_postal,
      status: b.status,
      total_amount: b.total_amount,
      issued_at: toIso(b.issued_at),
      created_by_user_id: b.created_by_user_id ? userIdMap.get(b.created_by_user_id) : null,
      created_at: toIso(b.created_at),
      updated_at: toIso(b.updated_at),
    })),
  );

  // 9) Resync identity sequences + counters
  const { error: rErr } = await supabase.rpc("resync_after_migration");
  if (rErr) throw new Error(`resync: ${rErr.message}`);
  console.log("\nSequences and counters resynced.");

  console.log("\nLogin credentials:");
  for (const u of users) {
    console.log(`  ${u.username} / ${KNOWN_PASSWORDS[u.username] ?? FALLBACK_PASSWORD}`);
  }
  console.log("\nDone.");
}

main().catch((e) => {
  console.error("\nMigration failed:", e.message);
  process.exit(1);
});
