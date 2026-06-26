"use client";
import { useState, useEffect, useCallback } from "react";
import { use } from "react";
import { useRouter } from "next/navigation";
import {
  Box, Typography, Paper, Chip, Button, IconButton, Grid, Alert,
  CircularProgress, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Stack, LinearProgress,
} from "@mui/material";
import { ArrowBack, Print, Delete } from "@mui/icons-material";
import { useAuth } from "@/components/ui/AuthProvider";
import { apiFetch } from "@/hooks/useApi";
import type { Ticket, Payment } from "@/types";
import { PAYMENT_METHOD_LABELS } from "@/types";

export default function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useAuth();
  const router = useRouter();

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [summary, setSummary] = useState({ paid: 0, remaining: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchTicket = useCallback(async () => {
    try {
      const data = await apiFetch<{
        ticket: Ticket;
        payments: Payment[];
        summary: { paid: number; remaining: number };
      }>(`/api/tickets/${id}`);
      setTicket(data.ticket);
      setPayments(data.payments);
      setSummary(data.summary);
    } catch {
      setError("Ticket no encontrado");
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    fetchTicket().finally(() => setLoading(false));
  }, [fetchTicket]);

  // Admin-only: delete a single payment record
  const handleDeletePayment = async (paymentId: number) => {
    if (!confirm("¿Eliminar este pago?")) return;
    try {
      await apiFetch(`/api/payments/${paymentId}`, { method: "DELETE" });
      fetchTicket();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al eliminar pago");
    }
  };

  if (loading) return <Box sx={{ display: "flex", justifyContent: "center", pt: 8 }}><CircularProgress /></Box>;
  if (error || !ticket) return <Box><Alert severity="error">{error || "Ticket no encontrado"}</Alert></Box>;

  const paidPercent = Math.min(100, (summary.paid / (ticket.productPriceSnapshot || 1)) * 100);
  const hasItems = ticket.items && ticket.items.length > 0;

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3, "@media print": { display: "none" } }}>
        <IconButton onClick={() => router.back()}><ArrowBack /></IconButton>
        <Box sx={{ flex: 1 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Typography variant="h4" sx={{ fontWeight: 700 }}>{ticket.ticketCode}</Typography>
            <Chip
              label={ticket.status === "open" ? "Abierto" : ticket.status === "paid" ? "Pagado" : "Cancelado"}
              color={ticket.status === "paid" ? "success" : ticket.status === "cancelled" ? "default" : "warning"}
            />
          </Box>
          <Typography variant="body2" color="text.secondary">
            Para registrar un pago ve a: Clientes → Perfil → Adeudos
          </Typography>
        </Box>
        <Button startIcon={<Print />} variant="outlined" onClick={() => window.print()}>Imprimir</Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Grid container spacing={3}>
        {/* Ticket info */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, height: "100%" }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }} gutterBottom>Información del Ticket</Typography>
            <Stack spacing={1.5}>
              {[
                { label: "Código", value: ticket.ticketCode },
                { label: "No. Cliente", value: ticket.clientNumber != null ? `#${ticket.clientNumber}` : "—" },
                { label: "Cliente", value: ticket.clientName || "—" },
                { label: "Fecha", value: new Date(ticket.createdAt).toLocaleString("es-MX", { timeZone: "America/Mexico_City" }) },
              ].map(({ label, value }) => (
                <Box key={label} sx={{ display: "flex", gap: 2 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ minWidth: 90 }}>{label}:</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>{value}</Typography>
                </Box>
              ))}
              {ticket.patients && ticket.patients.length > 0 && (
                <Box sx={{ display: "flex", gap: 2 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ minWidth: 90 }}>
                    {ticket.patients.length === 1 ? "Paciente" : "Pacientes"}:
                  </Typography>
                  <Box>
                    {ticket.patients.map((p) => (
                      <Typography key={p.id} variant="body2" sx={{ fontWeight: 500 }}>
                        {p.name}{p.notes ? ` — ${p.notes}` : ""}
                      </Typography>
                    ))}
                  </Box>
                </Box>
              )}
              {ticket.notes && (
                <Box sx={{ display: "flex", gap: 2 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ minWidth: 90 }}>Notas:</Typography>
                  <Typography variant="body2">{ticket.notes}</Typography>
                </Box>
              )}
            </Stack>
          </Paper>
        </Grid>

        {/* Payment progress */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, height: "100%" }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }} gutterBottom>Estado de Cuenta</Typography>
            <Box sx={{ mb: 2 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                <Typography variant="body2" color="text.secondary">Progreso de pago</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{paidPercent.toFixed(0)}%</Typography>
              </Box>
              <LinearProgress
                variant="determinate" value={paidPercent}
                sx={{ height: 10, borderRadius: 5 }}
                color={paidPercent >= 100 ? "success" : "primary"}
              />
            </Box>
            <Grid container spacing={2}>
              {[
                { label: "Total", value: ticket.productPriceSnapshot, color: "text.primary" },
                { label: "Pagado", value: summary.paid, color: "success.main" },
                { label: "Saldo", value: summary.remaining, color: summary.remaining > 0 ? "error.main" : "success.main" },
              ].map(({ label, value, color }) => (
                <Grid size={{ xs: 4 }} key={label}>
                  <Box sx={{ textAlign: "center" }}>
                    <Typography variant="caption" color="text.secondary">{label}</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700 }} color={color}>
                      ${value.toFixed(2)}
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>

        {/* Line items (if any) */}
        {hasItems && (
          <Grid size={{ xs: 12 }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }} gutterBottom>Productos / Servicios</Typography>
            <TableContainer component={Paper}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Producto / Servicio</TableCell>
                    <TableCell align="right">Precio</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {ticket.items!.map((item) => (
                    <TableRow key={item.id} hover>
                      <TableCell sx={{ fontWeight: 500 }}>{item.productName}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>${item.unitPrice.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                  {(ticket.discountPercent ?? 0) > 0 && (
                    <>
                      <TableRow>
                        <TableCell sx={{ textAlign: "right", color: "text.secondary" }}>Subtotal</TableCell>
                        <TableCell align="right">${ticket.items!.reduce((s, i) => s + i.unitPrice, 0).toFixed(2)}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell sx={{ textAlign: "right", color: "error.main" }}>Descuento ({ticket.discountPercent}%)</TableCell>
                        <TableCell align="right" sx={{ color: "error.main" }}>
                          −${(ticket.items!.reduce((s, i) => s + i.unitPrice, 0) * (ticket.discountPercent! / 100)).toFixed(2)}
                        </TableCell>
                      </TableRow>
                    </>
                  )}
                  <TableRow sx={{ bgcolor: "background.default" }}>
                    <TableCell sx={{ fontWeight: 700, textAlign: "right" }}>Total</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, fontSize: 15, color: "primary.dark" }}>
                      ${ticket.productPriceSnapshot.toFixed(2)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>
          </Grid>
        )}

        {/* Payments — read-only; admin can delete */}
        <Grid size={{ xs: 12 }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }} gutterBottom>Historial de Pagos</Typography>
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Fecha</TableCell>
                  <TableCell>Forma de Pago</TableCell>
                  <TableCell align="right">Monto</TableCell>
                  <TableCell>Notas</TableCell>
                  {user?.role === "admin" && <TableCell align="right">Acción</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {payments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 3, color: "text.secondary" }}>
                      Sin pagos registrados — usa el perfil del cliente para agregar pagos
                    </TableCell>
                  </TableRow>
                ) : (
                  payments.map((p) => (
                    <TableRow key={p.id} hover>
                      <TableCell>
                        {new Date(p.paidAt).toLocaleString("es-MX", { timeZone: "America/Mexico_City" })}
                      </TableCell>
                      <TableCell><Chip label={PAYMENT_METHOD_LABELS[p.method]} size="small" /></TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, color: "success.main" }}>
                        ${p.amount.toFixed(2)}
                      </TableCell>
                      <TableCell>{p.notes || "—"}</TableCell>
                      {user?.role === "admin" && (
                        <TableCell align="right">
                          <IconButton size="small" color="error" onClick={() => handleDeletePayment(p.id)}>
                            <Delete fontSize="small" />
                          </IconButton>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Grid>
      </Grid>

      <style>{`@media print { .MuiAppBar-root, .MuiDrawer-root { display: none !important; } }`}</style>
    </Box>
  );
}
