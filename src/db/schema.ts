import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const counters = sqliteTable("counters", {
  name: text("name").primaryKey(),
  value: integer("value").notNull().default(0),
});

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["admin", "employee"] }).notNull().default("employee"),
  displayName: text("display_name").notNull(),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const clients = sqliteTable("clients", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  clientNumber: integer("client_number").notNull().unique(),
  name: text("name").notNull(),
  location: text("location"),
  email: text("email"),
  phone: text("phone"),
  curp: text("curp"),
  codigoPostal: text("codigo_postal"),
  regimenFiscal: text("regimen_fiscal"),
  isDeleted: integer("is_deleted", { mode: "boolean" }).notNull().default(false),
  deletedAt: text("deleted_at"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const patients = sqliteTable("patients", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  clientId: integer("client_id")
    .notNull()
    .references(() => clients.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const products = sqliteTable("products", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  price: real("price").notNull(),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const tickets = sqliteTable("tickets", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ticketCode: text("ticket_code").notNull().unique(),
  ticketSeq: integer("ticket_seq").notNull().unique(),
  clientId: integer("client_id")
    .notNull()
    .references(() => clients.id, { onDelete: "restrict" }),
  createdByUserId: integer("created_by_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  productNameSnapshot: text("product_name_snapshot").notNull(),
  productPriceSnapshot: real("product_price_snapshot").notNull(),
  discountPercent: real("discount_percent").notNull().default(0),
  status: text("status", { enum: ["open", "paid", "cancelled"] }).notNull().default("open"),
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const ticketItems = sqliteTable("ticket_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ticketId: integer("ticket_id")
    .notNull()
    .references(() => tickets.id, { onDelete: "cascade" }),
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  productName: text("product_name").notNull(),
  unitPrice: real("unit_price").notNull(),
  quantity: real("quantity").notNull().default(1),
  subtotal: real("subtotal").notNull(),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const payments = sqliteTable("payments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ticketId: integer("ticket_id")
    .notNull()
    .references(() => tickets.id, { onDelete: "cascade" }),
  method: text("method", { enum: ["cash", "credit_card", "debit_card", "transfer"] }).notNull(),
  amount: real("amount").notNull(),
  receivedByUserId: integer("received_by_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  paidAt: text("paid_at").notNull().default(sql`(datetime('now'))`),
  paidDate: text("paid_date").notNull(),
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const bills = sqliteTable("bills", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  billCode: text("bill_code").notNull().unique(),
  billSeq: integer("bill_seq").notNull().unique(),
  ticketId: integer("ticket_id").references(() => tickets.id, { onDelete: "set null" }),
  ticketCodeSnapshot: text("ticket_code_snapshot").notNull(),
  clientIdRef: integer("client_id_ref"),
  clientNameSnapshot: text("client_name_snapshot").notNull(),
  clientCurpSnapshot: text("client_curp_snapshot"),
  clientEmailSnapshot: text("client_email_snapshot"),
  clientAddressSnapshot: text("client_address_snapshot"),
  clientRegimenFiscalSnapshot: text("client_regimen_fiscal_snapshot"),
  clientCodigoPostalSnapshot: text("client_codigo_postal_snapshot"),
  productNameSnapshot: text("product_name_snapshot").notNull(),
  productPriceSnapshot: real("product_price_snapshot").notNull(),
  invoiceIssuerName: text("invoice_issuer_name"),
  invoiceReceiverName: text("invoice_receiver_name"),
  issuerName: text("issuer_name"),
  issuerRfc: text("issuer_rfc"),
  issuerAddress: text("issuer_address"),
  issuerRegimenFiscal: text("issuer_regimen_fiscal"),
  issuerCodigoPostal: text("issuer_codigo_postal"),
  status: text("status", { enum: ["draft", "issued", "cancelled"] }).notNull().default("draft"),
  totalAmount: real("total_amount").notNull(),
  issuedAt: text("issued_at"),
  createdByUserId: integer("created_by_user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});
