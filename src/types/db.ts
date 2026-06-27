// Row shapes returned by Supabase (snake_case, matching the SQL schema).

export type UserRole = "admin" | "employee";
export type TicketStatus = "open" | "paid" | "cancelled";
export type PaymentMethod = "cash" | "credit_card" | "debit_card" | "transfer";
export type BillStatus = "draft" | "issued" | "cancelled";

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: number;
  client_number: number;
  name: string;
  location: string | null;
  email: string | null;
  phone: string | null;
  curp: string | null;
  codigo_postal: string | null;
  regimen_fiscal: string | null;
  is_deleted: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Patient {
  id: number;
  client_id: number;
  name: string;
  notes: string | null;
  created_at: string;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Ticket {
  id: number;
  ticket_code: string;
  ticket_seq: number;
  client_id: number;
  created_by_user_id: string;
  product_id: number | null;
  product_name_snapshot: string;
  product_price_snapshot: number;
  discount_percent: number;
  status: TicketStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TicketItem {
  id: number;
  ticket_id: number;
  product_id: number | null;
  product_name: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
  created_at: string;
}

export interface Payment {
  id: number;
  ticket_id: number;
  method: PaymentMethod;
  amount: number;
  received_by_user_id: string;
  paid_at: string;
  paid_date: string;
  notes: string | null;
  created_at: string;
}

export interface Bill {
  id: number;
  bill_code: string;
  bill_seq: number;
  ticket_id: number | null;
  ticket_code_snapshot: string;
  client_id_ref: number | null;
  client_name_snapshot: string;
  client_curp_snapshot: string | null;
  client_email_snapshot: string | null;
  client_address_snapshot: string | null;
  client_regimen_fiscal_snapshot: string | null;
  client_codigo_postal_snapshot: string | null;
  product_name_snapshot: string;
  product_price_snapshot: number;
  invoice_issuer_name: string | null;
  invoice_receiver_name: string | null;
  status: BillStatus;
  total_amount: number;
  issued_at: string | null;
  created_by_user_id: string | null;
  created_at: string;
  updated_at: string;
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Efectivo",
  credit_card: "Tarjeta de Crédito",
  debit_card: "Tarjeta de Débito",
  transfer: "Transferencia",
};
