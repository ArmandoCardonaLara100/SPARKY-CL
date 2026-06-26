export type UserRole = "admin" | "employee";

export interface AuthUser {
  id: number;
  username: string;
  role: UserRole;
  displayName: string;
}

export interface Client {
  id: number;
  clientNumber: number;
  name: string;
  location?: string | null;
  email?: string | null;
  phone?: string | null;
  curp?: string | null;
  codigoPostal?: string | null;
  regimenFiscal?: string | null;
  createdAt: string;
}

export interface Patient {
  id: number;
  clientId: number;
  name: string;
  notes?: string | null;
  createdAt: string;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  isActive: boolean;
}

export type TicketStatus = "open" | "paid" | "cancelled";
export type PaymentMethod = "cash" | "credit_card" | "debit_card" | "transfer";
export type BillStatus = "draft" | "issued" | "cancelled";

export interface TicketItem {
  id: number;
  ticketId: number;
  productId?: number | null;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Ticket {
  id: number;
  ticketCode: string;
  ticketSeq: number;
  clientId: number;
  clientName?: string;
  clientNumber?: number;
  clientEmail?: string | null;
  createdByUserId: number;
  createdByName?: string;
  productId?: number | null;
  productNameSnapshot: string;
  productPriceSnapshot: number;
  discountPercent?: number;
  status: TicketStatus;
  notes?: string | null;
  createdAt: string;
  items?: TicketItem[];
  patients?: { id: number; name: string; notes?: string | null }[];
}

export interface Payment {
  id: number;
  ticketId: number;
  method: PaymentMethod;
  amount: number;
  receivedByUserId: number;
  receivedByName?: string;
  paidAt: string;
  notes?: string | null;
}

export interface Bill {
  id: number;
  billCode: string;
  billSeq: number;
  ticketId?: number | null;
  ticketCodeSnapshot: string;
  clientIdRef?: number | null;
  clientNameSnapshot: string;
  clientCurpSnapshot?: string | null;
  clientEmailSnapshot?: string | null;
  clientAddressSnapshot?: string | null;
  clientRegimenFiscalSnapshot?: string | null;
  clientCodigoPostalSnapshot?: string | null;
  productNameSnapshot: string;
  productPriceSnapshot: number;
  invoiceIssuerName?: string | null;
  invoiceReceiverName?: string | null;
  issuerName?: string | null;
  issuerRfc?: string | null;
  issuerAddress?: string | null;
  issuerRegimenFiscal?: string | null;
  issuerCodigoPostal?: string | null;
  status: BillStatus;
  totalAmount: number;
  issuedAt?: string | null;
  createdAt: string;
}

export interface DebtEntry {
  ticketId: number;
  ticketCode: string;
  billCode?: string | null;
  total: number;
  paid: number;
  remaining: number;
  status: TicketStatus;
  createdAt: string;
  payments: Payment[];
}

export interface CorteTicket {
  ticketCode: string;
  clientName: string;
  productName: string;
  amount: number;
  payments: { method: PaymentMethod; amount: number }[];
}

export interface CorteSummary {
  userId: number;
  userName: string;
  date: string;
  tickets: CorteTicket[];
  totals: Record<PaymentMethod, number>;
  grandTotal: number;
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Efectivo",
  credit_card: "Tarjeta de Crédito",
  debit_card: "Tarjeta de Débito",
  transfer: "Transferencia",
};

export const REGIMEN_FISCAL_OPTIONS = [
  { code: "601", label: "601 - General de Ley Personas Morales" },
  { code: "603", label: "603 - Personas Morales con Fines no Lucrativos" },
  { code: "605", label: "605 - Sueldos y Salarios e Ingresos Asimilados a Salarios" },
  { code: "606", label: "606 - Arrendamiento" },
  { code: "607", label: "607 - Régimen de Enajenación o Adquisición de Bienes" },
  { code: "608", label: "608 - Demás ingresos" },
  { code: "610", label: "610 - Residentes en el Extranjero sin Establecimiento Permanente en México" },
  { code: "611", label: "611 - Ingresos por Dividendos (socios y accionistas)" },
  { code: "612", label: "612 - Personas Físicas con Actividades Empresariales y Profesionales" },
  { code: "614", label: "614 - Ingresos por intereses" },
  { code: "615", label: "615 - Régimen de los ingresos por obtención de premios" },
  { code: "616", label: "616 - Sin obligaciones fiscales" },
  { code: "620", label: "620 - Sociedades Cooperativas de Producción que optan por diferir sus ingresos" },
  { code: "621", label: "621 - Incorporación Fiscal" },
  { code: "622", label: "622 - Actividades Agrícolas, Ganaderas, Silvícolas y Pesqueras" },
  { code: "623", label: "623 - Opcional para Grupos de Sociedades" },
  { code: "624", label: "624 - Coordinados" },
  { code: "625", label: "625 - Régimen de las Actividades Empresariales con ingresos a través de Plataformas Tecnológicas" },
  { code: "626", label: "626 - Régimen Simplificado de Confianza" },
];
