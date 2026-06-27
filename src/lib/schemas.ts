import { z } from "zod";

// Plain optional text — empty strings are normalized to null in the DB/RPC layer.
const optionalText = z.string().trim().optional();

export const clientSchema = z.object({
  name: z.string().trim().min(1, "Nombre requerido"),
  location: optionalText,
  email: z
    .union([z.literal(""), z.string().trim().email("Email inválido")])
    .optional(),
  phone: optionalText,
  curp: optionalText,
  codigo_postal: optionalText,
  regimen_fiscal: optionalText,
});
export type ClientInput = z.infer<typeof clientSchema>;

export const patientSchema = z.object({
  name: z.string().trim().min(1, "Nombre requerido"),
  notes: optionalText,
});
export type PatientInput = z.infer<typeof patientSchema>;

// Form number fields are registered with { valueAsNumber: true }, so no coercion.
export const productSchema = z.object({
  name: z.string().trim().min(1, "Nombre requerido"),
  price: z.number({ message: "Precio inválido" }).min(0, "Precio inválido"),
  is_active: z.boolean(),
});
export type ProductInput = z.infer<typeof productSchema>;

export const paymentMethodEnum = z.enum([
  "cash",
  "credit_card",
  "debit_card",
  "transfer",
]);

export const paymentSchema = z.object({
  method: paymentMethodEnum,
  amount: z.number({ message: "Monto inválido" }).positive("Monto inválido"),
  notes: optionalText,
});
export type PaymentInput = z.infer<typeof paymentSchema>;

// Server-side schemas (validated in Server Actions, not bound to RHF) — coercion is fine here.
export const ticketLineSchema = z.object({
  product_id: z.number().int().nullable(),
  product_name: z.string().trim().min(1),
  unit_price: z.coerce.number().min(0),
  quantity: z.coerce.number().positive().default(1),
});

export const ticketSchema = z.object({
  client_id: z.coerce.number().int().positive("Cliente requerido"),
  items: z.array(ticketLineSchema).min(1, "Agrega al menos un producto"),
  discount_percent: z.coerce.number().min(0).max(100).default(0),
  notes: optionalText,
  ticket_date: optionalText,
});
export type TicketInput = z.infer<typeof ticketSchema>;

export const billSchema = z.object({
  ticket_id: z.coerce.number().int().positive("Ticket requerido"),
  invoice_issuer_name: optionalText,
  invoice_receiver_name: optionalText,
});
export type BillInput = z.infer<typeof billSchema>;

export const userSchema = z.object({
  username: z.string().trim().min(3, "Mínimo 3 caracteres"),
  display_name: z.string().trim().min(1, "Nombre requerido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
  role: z.enum(["admin", "employee"]),
});
export type UserInput = z.infer<typeof userSchema>;

// Form variant: password optional (blank = keep current on edit, validated on create in the action).
export const userFormSchema = z.object({
  username: z.string().trim().min(3, "Mínimo 3 caracteres"),
  display_name: z.string().trim().min(1, "Nombre requerido"),
  password: z.union([z.literal(""), z.string().min(6, "Mínimo 6 caracteres")]).optional(),
  role: z.enum(["admin", "employee"]),
});
export type UserFormInput = z.infer<typeof userFormSchema>;
