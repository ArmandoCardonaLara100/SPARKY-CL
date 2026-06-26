"use client";
import { useState, useEffect, useCallback } from "react";
import { use } from "react";
import { useRouter } from "next/navigation";
import {
  Box, Typography, Paper, Tabs, Tab, Chip, Button, IconButton,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Alert, CircularProgress, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Select, MenuItem, FormControl, InputLabel,
  Grid, List, ListItem, ListItemText,
  Tooltip, Stack, Collapse,
} from "@mui/material";
import {
  ArrowBack, Edit, Receipt, Add, Delete, CreditCard, AttachMoney,
  AccountBalance, SwapHoriz, KeyboardArrowDown, KeyboardArrowUp,
} from "@mui/icons-material";
import { useAuth } from "@/components/ui/AuthProvider";
import { apiFetch } from "@/hooks/useApi";
import type { Client, Patient, DebtEntry, Payment } from "@/types";
import { PAYMENT_METHOD_LABELS, REGIMEN_FISCAL_OPTIONS } from "@/types";
import ClientForm from "@/components/clients/ClientForm";

const methodIcons: Record<string, React.ReactNode> = {
  cash: <AttachMoney fontSize="small" />,
  credit_card: <CreditCard fontSize="small" />,
  debit_card: <CreditCard fontSize="small" />,
  transfer: <SwapHoriz fontSize="small" />,
};

function TabPanel({ children, value, index }: { children: React.ReactNode; value: number; index: number }) {
  return value === index ? <Box sx={{ pt: 3 }}>{children}</Box> : null;
}

// Expandable debt row with payments list
function DebtRow({
  debt,
  isAdmin,
  onAddPayment,
  onDeletePayment,
}: {
  debt: DebtEntry;
  isAdmin: boolean;
  onAddPayment: (ticketId: number) => void;
  onDeletePayment: (paymentId: number, amount: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const hasPayments = debt.payments.length > 0;

  return (
    <>
      <TableRow hover sx={{ "& > td": { borderBottom: open ? 0 : undefined } }}>
        <TableCell>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            {hasPayments ? (
              <IconButton size="small" onClick={() => setOpen(!open)} sx={{ p: 0.25 }}>
                {open ? <KeyboardArrowUp fontSize="small" /> : <KeyboardArrowDown fontSize="small" />}
              </IconButton>
            ) : (
              <Box sx={{ width: 28 }} />
            )}
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600 }} color="primary">
                {debt.ticketCode}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {new Date(debt.createdAt).toLocaleDateString("es-MX")}
              </Typography>
            </Box>
          </Box>
        </TableCell>
        <TableCell>
          {debt.billCode ? (
            <Chip label={debt.billCode} size="small" variant="outlined" />
          ) : "—"}
        </TableCell>
        <TableCell align="right">${debt.total.toFixed(2)}</TableCell>
        <TableCell align="right" sx={{ color: "success.main", fontWeight: 600 }}>
          ${debt.paid.toFixed(2)}
        </TableCell>
        <TableCell align="right" sx={{ color: debt.remaining > 0 ? "error.main" : "success.main", fontWeight: 700 }}>
          ${debt.remaining.toFixed(2)}
        </TableCell>
        <TableCell>
          <Chip
            label={debt.status === "open" ? "Abierto" : debt.status === "paid" ? "Pagado" : "Cancelado"}
            size="small"
            color={debt.status === "paid" ? "success" : debt.status === "cancelled" ? "default" : "warning"}
          />
        </TableCell>
        <TableCell align="right">
          {debt.status === "open" && debt.remaining > 0 && (
            <Button size="small" variant="outlined" startIcon={<Add />} onClick={() => onAddPayment(debt.ticketId)}>
              Pago
            </Button>
          )}
        </TableCell>
      </TableRow>

      {/* Expanded payments sub-row */}
      {hasPayments && (
        <TableRow>
          <TableCell colSpan={7} sx={{ py: 0, px: 2, bgcolor: "background.default" }}>
            <Collapse in={open} timeout="auto" unmountOnExit>
              <Box sx={{ py: 1.5 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, mb: 1, display: "block" }}>
                  Pagos registrados ({debt.payments.length})
                </Typography>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, fontSize: 11 }}>Fecha</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: 11 }}>Método</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, fontSize: 11 }}>Monto</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: 11 }}>Notas</TableCell>
                      {isAdmin && <TableCell align="right" sx={{ fontWeight: 700, fontSize: 11 }}>Acción</TableCell>}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {debt.payments.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell sx={{ fontSize: 12 }}>
                          {new Date(p.paidAt).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" })}
                        </TableCell>
                        <TableCell sx={{ fontSize: 12 }}>
                          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                            {methodIcons[p.method]}
                            {PAYMENT_METHOD_LABELS[p.method]}
                          </Box>
                        </TableCell>
                        <TableCell align="right" sx={{ fontSize: 12, fontWeight: 600, color: "success.main" }}>
                          ${p.amount.toFixed(2)}
                        </TableCell>
                        <TableCell sx={{ fontSize: 12, color: "text.secondary" }}>
                          {p.notes || "—"}
                        </TableCell>
                        {isAdmin && (
                          <TableCell align="right">
                            <Tooltip title="Eliminar pago">
                              <IconButton size="small" color="error" onClick={() => onDeletePayment(p.id, p.amount)}>
                                <Delete fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            </Collapse>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}

export default function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useAuth();
  const router = useRouter();

  const [client, setClient] = useState<Client | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [debts, setDebts] = useState<DebtEntry[]>([]);
  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);

  // Add payment dialog
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentTicketId, setPaymentTicketId] = useState<number | null>(null);
  const [paymentForm, setPaymentForm] = useState({ method: "cash", amount: "", notes: "" });
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState("");

  // Delete payment dialog
  const [deletePaymentId, setDeletePaymentId] = useState<number | null>(null);
  const [deletePaymentAmount, setDeletePaymentAmount] = useState(0);
  const [deletePaymentLoading, setDeletePaymentLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const fetchClient = useCallback(async () => {
    try {
      const data = await apiFetch<{ client: Client; patients: Patient[] }>(`/api/clients/${id}`);
      setClient(data.client);
      setPatients(data.patients);
    } catch {
      setError("Cliente no encontrado");
    }
  }, [id]);

  const fetchDebts = useCallback(async () => {
    try {
      const data = await apiFetch<{ debts: DebtEntry[] }>(`/api/clients/${id}/debts`);
      setDebts(data.debts);
    } catch {}
  }, [id]);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchClient(), fetchDebts()]).finally(() => setLoading(false));
  }, [fetchClient, fetchDebts]);

  const openPayment = (ticketId: number) => {
    setPaymentTicketId(ticketId);
    setPaymentForm({ method: "cash", amount: "", notes: "" });
    setPaymentError("");
    setPaymentOpen(true);
  };

  const handlePayment = async () => {
    if (!paymentTicketId) return;
    const amount = parseFloat(paymentForm.amount);
    if (isNaN(amount) || amount <= 0) { setPaymentError("Monto inválido"); return; }
    setPaymentLoading(true);
    try {
      await apiFetch(`/api/tickets/${paymentTicketId}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(paymentForm),
      });
      setPaymentOpen(false);
      fetchDebts();
    } catch (err: unknown) {
      setPaymentError(err instanceof Error ? err.message : "Error al registrar pago");
    } finally {
      setPaymentLoading(false);
    }
  };

  const openDeletePayment = (paymentId: number, amount: number) => {
    setDeletePaymentId(paymentId);
    setDeletePaymentAmount(amount);
    setDeleteError("");
  };

  const handleDeletePayment = async () => {
    if (!deletePaymentId) return;
    setDeletePaymentLoading(true);
    try {
      await apiFetch(`/api/payments/${deletePaymentId}`, { method: "DELETE" });
      setDeletePaymentId(null);
      fetchDebts();
    } catch (err: unknown) {
      setDeleteError(err instanceof Error ? err.message : "Error al eliminar pago");
    } finally {
      setDeletePaymentLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", pt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !client) {
    return (
      <Box>
        <Alert severity="error">{error || "Cliente no encontrado"}</Alert>
        <Button sx={{ mt: 2 }} startIcon={<ArrowBack />} onClick={() => router.back()}>
          Volver
        </Button>
      </Box>
    );
  }

  const totalDebt = debts.reduce((s, d) => s + d.remaining, 0);

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
        <IconButton onClick={() => router.back()}>
          <ArrowBack />
        </IconButton>
        <Box sx={{ flex: 1 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Typography variant="h4" sx={{ fontWeight: 700 }}>{client.name}</Typography>
            <Chip label={`#${client.clientNumber}`} color="primary" size="small" />
          </Box>
          <Typography variant="body2" color="text.secondary">Perfil de Cliente</Typography>
        </Box>
        <Button variant="outlined" startIcon={<Edit />} onClick={() => setEditOpen(true)}>
          Editar
        </Button>
      </Box>

      <Paper sx={{ borderBottom: 1, borderColor: "divider", mb: 0 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)}>
          <Tab label="Perfil" />
          <Tab
            label={
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                Adeudos
                {totalDebt > 0 && (
                  <Chip label={`$${totalDebt.toFixed(2)}`} size="small" color="error" />
                )}
              </Box>
            }
          />
        </Tabs>
      </Paper>

      <TabPanel value={tab} index={0}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }} gutterBottom>
                Información de Contacto
              </Typography>
              <Stack spacing={1.5}>
                {[
                  { label: "Teléfono", value: client.phone },
                  { label: "Email", value: client.email },
                  { label: "Ubicación", value: client.location },
                ].map(({ label, value }) => (
                  <Box key={label} sx={{ display: "flex", gap: 2 }}>
                    <Typography variant="body2" color="text.secondary" sx={{ minWidth: 90 }}>{label}:</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>{value || "—"}</Typography>
                  </Box>
                ))}
              </Stack>
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }} gutterBottom>
                Datos de Facturación
              </Typography>
              <Stack spacing={1.5}>
                {[
                  { label: "CURP", value: client.curp },
                  { label: "Código Postal", value: client.codigoPostal },
                  { label: "Régimen Fiscal", value: client.regimenFiscal ? REGIMEN_FISCAL_OPTIONS.find(o => o.code === client.regimenFiscal)?.label || client.regimenFiscal : null },
                ].map(({ label, value }) => (
                  <Box key={label} sx={{ display: "flex", gap: 2 }}>
                    <Typography variant="body2" color="text.secondary" sx={{ minWidth: 110 }}>{label}:</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>{value || "—"}</Typography>
                  </Box>
                ))}
              </Stack>
            </Paper>
          </Grid>
          {patients.length > 0 && (
            <Grid size={{ xs: 12 }}>
              <Paper sx={{ p: 3 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }} gutterBottom>
                  Pacientes ({patients.length})
                </Typography>
                <List dense>
                  {patients.map((p) => (
                    <ListItem key={p.id} disablePadding sx={{ py: 0.5 }}>
                      <ListItemText
                        primary={p.name}
                        secondary={p.notes || undefined}
                      />
                    </ListItem>
                  ))}
                </List>
              </Paper>
            </Grid>
          )}
        </Grid>
      </TabPanel>

      <TabPanel value={tab} index={1}>
        {debts.length === 0 ? (
          <Paper sx={{ p: 4, textAlign: "center" }}>
            <Receipt sx={{ fontSize: 48, color: "text.secondary", mb: 1 }} />
            <Typography color="text.secondary">Sin tickets registrados</Typography>
          </Paper>
        ) : (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Ticket</TableCell>
                  <TableCell>Factura</TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell align="right">Pagado</TableCell>
                  <TableCell align="right">Saldo</TableCell>
                  <TableCell>Estado</TableCell>
                  <TableCell align="right">Acción</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {debts.map((debt) => (
                  <DebtRow
                    key={debt.ticketId}
                    debt={debt}
                    isAdmin={user?.role === "admin"}
                    onAddPayment={openPayment}
                    onDeletePayment={openDeletePayment}
                  />
                ))}
                <TableRow sx={{ bgcolor: "background.default" }}>
                  <TableCell colSpan={2} sx={{ fontWeight: 700 }}>Total General</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>${debts.reduce((s, d) => s + d.total, 0).toFixed(2)}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: "success.main" }}>${debts.reduce((s, d) => s + d.paid, 0).toFixed(2)}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: totalDebt > 0 ? "error.main" : "success.main" }}>${totalDebt.toFixed(2)}</TableCell>
                  <TableCell colSpan={2} />
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </TabPanel>

      <ClientForm
        open={editOpen}
        client={client}
        onClose={() => setEditOpen(false)}
        onSaved={() => { setEditOpen(false); fetchClient(); }}
      />

      {/* Register payment dialog */}
      <Dialog open={paymentOpen} onClose={() => setPaymentOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Registrar Pago</DialogTitle>
        <DialogContent>
          {paymentError && <Alert severity="error" sx={{ mb: 2 }}>{paymentError}</Alert>}
          <FormControl fullWidth sx={{ mt: 1, mb: 2 }}>
            <InputLabel>Forma de Pago</InputLabel>
            <Select
              value={paymentForm.method}
              label="Forma de Pago"
              onChange={(e) => setPaymentForm((f) => ({ ...f, method: e.target.value }))}
              sx={{ borderRadius: 3 }}
            >
              {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
                <MenuItem key={key} value={key}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    {methodIcons[key]} {label}
                  </Box>
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            fullWidth
            label="Monto"
            type="number"
            value={paymentForm.amount}
            onChange={(e) => setPaymentForm((f) => ({ ...f, amount: e.target.value }))}
            slotProps={{ htmlInput: { min: 0, step: 0.01 } }}
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            label="Notas (opcional)"
            value={paymentForm.notes}
            onChange={(e) => setPaymentForm((f) => ({ ...f, notes: e.target.value }))}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setPaymentOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handlePayment} disabled={paymentLoading}>
            {paymentLoading ? <CircularProgress size={20} /> : "Registrar Pago"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete payment confirmation dialog */}
      <Dialog open={deletePaymentId !== null} onClose={() => setDeletePaymentId(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Eliminar Pago</DialogTitle>
        <DialogContent>
          {deleteError && <Alert severity="error" sx={{ mb: 2 }}>{deleteError}</Alert>}
          <Typography>
            ¿Está seguro de que desea eliminar este pago de{" "}
            <strong>${deletePaymentAmount.toFixed(2)}</strong>?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            El saldo del ticket se actualizará automáticamente.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setDeletePaymentId(null)}>Cancelar</Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDeletePayment}
            disabled={deletePaymentLoading}
          >
            {deletePaymentLoading ? <CircularProgress size={20} /> : "Eliminar Pago"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
