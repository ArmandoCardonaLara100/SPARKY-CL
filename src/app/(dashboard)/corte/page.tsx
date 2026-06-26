"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import {
  Box, Typography, Paper, Button, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Alert, CircularProgress,
  Select, MenuItem, FormControl, InputLabel, Grid, Chip, Divider, Stack,
  TextField, Dialog, DialogTitle, DialogContent, DialogActions,
} from "@mui/material";
import { PictureAsPdf, Refresh, Preview } from "@mui/icons-material";
import { useAuth } from "@/components/ui/AuthProvider";
import { apiFetch } from "@/hooks/useApi";
import { PAYMENT_METHOD_LABELS } from "@/types";
import type { PaymentMethod } from "@/types";

interface CorteData {
  userId: number;
  userName: string;
  date: string;
  tickets: Array<{
    ticketCode: string;
    clientName: string;
    productName: string;
    amount: number;
    payments: { method: string; amount: number }[];
  }>;
  totals: Record<string, number>;
  grandTotal: number;
  availableUsers: Array<{ id: number; display_name: string }>;
}

const PAYMENT_METHODS: PaymentMethod[] = ["cash", "credit_card", "debit_card", "transfer"];

/** Preview dialog — renders the same data as the corte table */
function CortePreview({
  open,
  data,
  date,
  onClose,
  onDownload,
  pdfLoading,
}: {
  open: boolean;
  data: CorteData | null;
  date: string;
  onClose: () => void;
  onDownload: () => void;
  pdfLoading: boolean;
}) {
  if (!data) return null;
  const formattedDate = new Date(date + "T12:00:00").toLocaleDateString("es-MX", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>
        Vista Previa — Corte de Caja
      </DialogTitle>
      <DialogContent dividers>
        {/* Header */}
        <Box sx={{ textAlign: "center", mb: 3 }}>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>Sparky.CL — Corte de Caja</Typography>
          <Typography variant="subtitle1" color="text.secondary">{data.userName}</Typography>
          <Typography variant="body2" color="text.secondary">{formattedDate}</Typography>
        </Box>

        <Divider sx={{ mb: 2 }} />

        {/* Transactions table */}
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>Transacciones ({data.tickets.length})</Typography>
        <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Ticket</TableCell>
                <TableCell>Cliente</TableCell>
                <TableCell>Servicio</TableCell>
                <TableCell align="right">Importe</TableCell>
                <TableCell>Pagos del Día</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.tickets.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 3, color: "text.secondary" }}>
                    Sin transacciones para esta fecha
                  </TableCell>
                </TableRow>
              ) : data.tickets.map((t) => (
                <TableRow key={t.ticketCode}>
                  <TableCell sx={{ fontWeight: 600 }}>{t.ticketCode}</TableCell>
                  <TableCell>{t.clientName}</TableCell>
                  <TableCell>{t.productName}</TableCell>
                  <TableCell align="right">${t.amount.toFixed(2)}</TableCell>
                  <TableCell>
                    {t.payments.map((p) => (
                      <Typography key={p.method} variant="caption" sx={{ display: "block" }}>
                        {PAYMENT_METHOD_LABELS[p.method as PaymentMethod] || p.method}: ${p.amount.toFixed(2)}
                      </Typography>
                    ))}
                    {t.payments.length === 0 && (
                      <Typography variant="caption" color="text.secondary">Sin cobros hoy</Typography>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <Divider sx={{ mb: 2 }} />

        {/* Totals by payment method */}
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>Resumen por Forma de Pago</Typography>
        <Stack spacing={0.5} sx={{ mb: 2 }}>
          {PAYMENT_METHODS.map((method) => (
            <Box key={method} sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
              <Typography variant="body2" color="text.secondary">{PAYMENT_METHOD_LABELS[method]}</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }} color={(data.totals[method] || 0) > 0 ? "success.main" : "text.disabled"}>
                ${(data.totals[method] || 0).toFixed(2)}
              </Typography>
            </Box>
          ))}
        </Stack>

        <Paper sx={{ p: 2, bgcolor: "primary.dark" }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: "white" }}>TOTAL</Typography>
            <Typography variant="h4" sx={{ fontWeight: 700, color: "white" }}>${data.grandTotal.toFixed(2)}</Typography>
          </Box>
        </Paper>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose}>Cerrar</Button>
        <Button
          variant="contained"
          startIcon={pdfLoading ? <CircularProgress size={16} /> : <PictureAsPdf />}
          onClick={onDownload}
          disabled={pdfLoading}
        >
          {pdfLoading ? "Generando…" : "Descargar PDF"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function CortePage() {
  const { user } = useAuth();
  const [data, setData] = useState<CorteData | null>(null);
  // Mexico City date as default — prevents UTC offset from showing wrong date
  const [date, setDate] = useState(
    () => new Date().toLocaleString("sv-SE", { timeZone: "America/Mexico_City" }).slice(0, 10)
  );
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Keep a ref to the latest fetchCorte so the interval doesn't capture a stale closure
  const fetchCorteRef = useRef<() => Promise<void>>(async () => {});

  const fetchCorte = useCallback(async () => {
    setError("");
    try {
      const params = new URLSearchParams({ date });
      if (selectedUserId) params.set("userId", selectedUserId);
      const result = await apiFetch<CorteData>(`/api/corte?${params}`);
      setData(result);
      // Auto-select current user on first load
      if (!selectedUserId && user) setSelectedUserId(String(user.id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al cargar corte");
    }
  }, [date, selectedUserId, user]);

  fetchCorteRef.current = fetchCorte;

  // Initial load + reload when date or user changes
  useEffect(() => {
    setLoading(true);
    fetchCorte().finally(() => setLoading(false));
  }, [date, fetchCorte]);

  // Auto-refresh every 30 seconds while the page is visible
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchCorteRef.current?.();
      }
    }, 30_000);
    return () => clearInterval(interval);
  }, []); // runs once on mount

  // Immediate refresh whenever the browser tab becomes visible again
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible") fetchCorteRef.current?.();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  const downloadPdf = async () => {
    setPdfLoading(true);
    try {
      const params = new URLSearchParams({ date });
      if (selectedUserId) params.set("userId", selectedUserId);
      const res = await fetch(`/api/corte/pdf?${params}`);
      if (!res.ok) throw new Error("Error al generar PDF");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `corte-${date}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al descargar PDF");
    } finally {
      setPdfLoading(false);
    }
  };

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>Corte de Caja</Typography>
          <Typography variant="body2" color="text.secondary">Reporte diario de transacciones por usuario</Typography>
        </Box>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          <Button startIcon={<Refresh />} variant="outlined" onClick={() => fetchCorte()}>
            Actualizar
          </Button>
          <Button
            startIcon={<Preview />}
            variant="outlined"
            onClick={() => setPreviewOpen(true)}
            disabled={!data}
          >
            Vista Previa
          </Button>
          <Button
            startIcon={pdfLoading ? <CircularProgress size={16} /> : <PictureAsPdf />}
            variant="contained"
            onClick={downloadPdf}
            disabled={pdfLoading || !data}
          >
            Exportar PDF
          </Button>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>{error}</Alert>}

      {/* Filters */}
      <Paper sx={{ p: 2.5, mb: 3 }}>
        <Grid container spacing={2} sx={{ alignItems: "center" }}>
          <Grid size={{ xs: 12, sm: 5 }}>
            <TextField
              fullWidth label="Fecha" type="date" size="small"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Grid>
          {user?.role === "admin" && data?.availableUsers && (
            <Grid size={{ xs: 12, sm: 5 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Usuario</InputLabel>
                <Select
                  value={selectedUserId}
                  label="Usuario"
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  sx={{ borderRadius: 3 }}
                >
                  {data.availableUsers.map((u) => (
                    <MenuItem key={u.id} value={String(u.id)}>{u.display_name}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          )}
        </Grid>
      </Paper>

      {/* Main content */}
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}><CircularProgress /></Box>
      ) : !data ? null : (
        <Grid container spacing={3}>
          {/* Tickets table */}
          <Grid size={{ xs: 12 }}>
            <Paper sx={{ p: 3 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>{data.userName}</Typography>
                <Chip
                  label={new Date(date + "T12:00:00").toLocaleDateString("es-MX", {
                    weekday: "long", year: "numeric", month: "long", day: "numeric",
                  })}
                  size="small"
                  color="primary"
                />
                <Chip label={`${data.tickets.length} ticket${data.tickets.length !== 1 ? "s" : ""}`} size="small" />
              </Box>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Ticket</TableCell>
                      <TableCell>Cliente</TableCell>
                      <TableCell>Servicio</TableCell>
                      <TableCell align="right">Importe</TableCell>
                      <TableCell>Pagos del Día</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.tickets.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} align="center" sx={{ py: 4, color: "text.secondary" }}>
                          Sin tickets para esta fecha
                        </TableCell>
                      </TableRow>
                    ) : data.tickets.map((t) => (
                      <TableRow key={t.ticketCode} hover>
                        <TableCell><Chip label={t.ticketCode} color="primary" size="small" variant="outlined" /></TableCell>
                        <TableCell>{t.clientName}</TableCell>
                        <TableCell>{t.productName}</TableCell>
                        <TableCell align="right">${t.amount.toFixed(2)}</TableCell>
                        <TableCell>
                          {t.payments.map((p) => (
                            <Chip
                              key={p.method}
                              label={`${PAYMENT_METHOD_LABELS[p.method as PaymentMethod] || p.method}: $${p.amount.toFixed(2)}`}
                              size="small"
                              sx={{ mr: 0.5, mb: 0.25 }}
                            />
                          ))}
                          {t.payments.length === 0 && (
                            <Typography variant="caption" color="text.secondary">Sin cobros hoy</Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          </Grid>

          {/* Totals summary */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }} gutterBottom>
                Resumen por Forma de Pago
              </Typography>
              <Stack spacing={1}>
                {PAYMENT_METHODS.map((method) => (
                  <Box key={method} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", py: 1, borderBottom: "1px solid", borderColor: "divider" }}>
                    <Typography variant="body2">{PAYMENT_METHOD_LABELS[method]}</Typography>
                    <Typography
                      variant="body1"
                      sx={{ fontWeight: 600 }}
                      color={(data.totals[method] || 0) > 0 ? "success.main" : "text.disabled"}
                    >
                      ${(data.totals[method] || 0).toFixed(2)}
                    </Typography>
                  </Box>
                ))}
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", pt: 1 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }} color="primary.dark">TOTAL</Typography>
                  <Typography variant="h5" sx={{ fontWeight: 700 }} color="primary.dark">
                    ${data.grandTotal.toFixed(2)}
                  </Typography>
                </Box>
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      )}

      {/* Preview modal */}
      <CortePreview
        open={previewOpen}
        data={data}
        date={date}
        onClose={() => setPreviewOpen(false)}
        onDownload={downloadPdf}
        pdfLoading={pdfLoading}
      />
    </Box>
  );
}
