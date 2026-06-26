"use client";
import { useState, useEffect, useCallback } from "react";
import { use } from "react";
import { useRouter } from "next/navigation";
import {
  Box, Typography, Paper, Chip, Button, IconButton, Grid, Alert,
  CircularProgress, TextField, Select, MenuItem, FormControl, InputLabel,
  Stack, Dialog, DialogTitle, DialogContent, DialogActions,
} from "@mui/material";
import { ArrowBack, Save, PictureAsPdf, Email } from "@mui/icons-material";
import { apiFetch } from "@/hooks/useApi";
import type { Bill } from "@/types";
import { REGIMEN_FISCAL_OPTIONS } from "@/types";

const STATUS_LABELS: Record<string, string> = { draft: "Borrador", issued: "Emitida", cancelled: "Cancelada" };
const STATUS_COLORS: Record<string, "warning" | "success" | "default"> = { draft: "warning", issued: "success", cancelled: "default" };

export default function BillDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const [bill, setBill] = useState<Bill | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [issuerForm, setIssuerForm] = useState({
    issuerName: "", issuerRfc: "", issuerAddress: "", issuerRegimenFiscal: "", issuerCodigoPostal: "",
    invoiceIssuerName: "", invoiceReceiverName: "", status: "draft",
  });

  // Email dialog state
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailAddress, setEmailAddress] = useState("");
  const [emailSending, setEmailSending] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [emailSuccess, setEmailSuccess] = useState("");

  const fetchBill = useCallback(async () => {
    try {
      const data = await apiFetch<{ bill: Bill }>(`/api/bills/${id}`);
      setBill(data.bill);
      setIssuerForm({
        issuerName: data.bill.issuerName || "",
        issuerRfc: data.bill.issuerRfc || "",
        issuerAddress: data.bill.issuerAddress || "",
        issuerRegimenFiscal: data.bill.issuerRegimenFiscal || "",
        issuerCodigoPostal: data.bill.issuerCodigoPostal || "",
        invoiceIssuerName: data.bill.invoiceIssuerName || "",
        invoiceReceiverName: data.bill.invoiceReceiverName || "",
        status: data.bill.status,
      });
    } catch {
      setError("Factura no encontrada");
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    fetchBill().finally(() => setLoading(false));
  }, [fetchBill]);

  const handleSave = async () => {
    setSaving(true);
    setError(""); setSuccess("");
    try {
      await apiFetch(`/api/bills/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(issuerForm),
      });
      setSuccess("Factura actualizada correctamente");
      fetchBill();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  const downloadPdf = async () => {
    try {
      const res = await fetch(`/api/bills/${id}/pdf`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${bill?.billCode}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Error al generar PDF");
    }
  };

  const openEmailDialog = () => {
    // Pre-fill with client email from bill snapshot if available
    setEmailAddress(bill?.clientEmailSnapshot || "");
    setEmailError("");
    setEmailSuccess("");
    setEmailOpen(true);
  };

  const handleSendEmail = async () => {
    const email = emailAddress.trim();
    if (!email) { setEmailError("Ingrese un email"); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setEmailError("Email inválido"); return; }

    setEmailSending(true);
    setEmailError("");
    setEmailSuccess("");
    try {
      const res = await apiFetch<{ ok: boolean; message: string }>(`/api/bills/${id}/send-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setEmailSuccess(res.message || "Factura enviada exitosamente");
    } catch (err: unknown) {
      setEmailError(err instanceof Error ? err.message : "Error al enviar email");
    } finally {
      setEmailSending(false);
    }
  };

  if (loading) return <Box sx={{ display: "flex", justifyContent: "center", pt: 8 }}><CircularProgress /></Box>;
  if (error && !bill) return <Box><Alert severity="error">{error}</Alert></Box>;
  if (!bill) return null;

  const issuerField = (key: keyof typeof issuerForm) => ({
    value: issuerForm[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setIssuerForm((f) => ({ ...f, [key]: e.target.value })),
  });

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <IconButton onClick={() => router.back()}><ArrowBack /></IconButton>
        <Box sx={{ flex: 1 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Typography variant="h4" sx={{ fontWeight: 700 }}>{bill.billCode}</Typography>
            <Chip label={STATUS_LABELS[bill.status]} color={STATUS_COLORS[bill.status]} />
          </Box>
          <Typography variant="body2" color="text.secondary">Detalle de Factura</Typography>
        </Box>
        <Button startIcon={<PictureAsPdf />} variant="outlined" onClick={downloadPdf}>Descargar PDF</Button>
        <Button startIcon={<Email />} variant="outlined" onClick={openEmailDialog}>
          Enviar por Email
        </Button>
        <Button startIcon={<Save />} variant="contained" onClick={handleSave} disabled={saving}>
          {saving ? <CircularProgress size={20} /> : "Guardar"}
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess("")}>{success}</Alert>}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }} gutterBottom color="primary.dark">Datos del Receptor</Typography>
            <Stack spacing={1.5}>
              {[
                { label: "Cliente", value: bill.clientNameSnapshot },
                { label: "CURP", value: bill.clientCurpSnapshot },
                { label: "Email", value: bill.clientEmailSnapshot },
                { label: "Dirección", value: bill.clientAddressSnapshot },
                { label: "Régimen Fiscal", value: bill.clientRegimenFiscalSnapshot },
                { label: "Código Postal", value: bill.clientCodigoPostalSnapshot },
              ].map(({ label, value }) => (
                <Box key={label} sx={{ display: "flex", gap: 2 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ minWidth: 110 }}>{label}:</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>{value || "—"}</Typography>
                </Box>
              ))}
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }} gutterBottom color="primary.dark">Referencia del Servicio</Typography>
            <Stack spacing={1.5}>
              {[
                { label: "Ticket", value: bill.ticketCodeSnapshot },
                { label: "Producto", value: bill.productNameSnapshot },
                { label: "Total", value: `$${bill.totalAmount.toFixed(2)}` },
                { label: "Fecha Creación", value: new Date(bill.createdAt).toLocaleDateString("es-MX") },
                { label: "Fecha Emisión", value: bill.issuedAt ? new Date(bill.issuedAt).toLocaleDateString("es-MX") : "—" },
              ].map(({ label, value }) => (
                <Box key={label} sx={{ display: "flex", gap: 2 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ minWidth: 110 }}>{label}:</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>{value}</Typography>
                </Box>
              ))}
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }} gutterBottom color="primary.dark">
              Datos del Emisor (Editable)
            </Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="Nombre del Emisor" {...issuerField("issuerName")} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="RFC del Emisor" {...issuerField("issuerRfc")} slotProps={{ htmlInput: { style: { textTransform: "uppercase" } } }} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="Dirección" {...issuerField("issuerAddress")} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="Código Postal" {...issuerField("issuerCodigoPostal")} />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth>
                  <InputLabel>Régimen Fiscal del Emisor</InputLabel>
                  <Select value={issuerForm.issuerRegimenFiscal} label="Régimen Fiscal del Emisor" onChange={(e) => setIssuerForm((f) => ({ ...f, issuerRegimenFiscal: e.target.value }))} sx={{ borderRadius: 3 }}>
                    <MenuItem value=""><em>Sin especificar</em></MenuItem>
                    {REGIMEN_FISCAL_OPTIONS.map((o) => <MenuItem key={o.code} value={o.code}>{o.label}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="Nombre Emisor en Factura" {...issuerField("invoiceIssuerName")} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="Nombre Receptor en Factura" {...issuerField("invoiceReceiverName")} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <FormControl fullWidth>
                  <InputLabel>Estado</InputLabel>
                  <Select value={issuerForm.status} label="Estado" onChange={(e) => setIssuerForm((f) => ({ ...f, status: e.target.value }))} sx={{ borderRadius: 3 }}>
                    <MenuItem value="draft">Borrador</MenuItem>
                    <MenuItem value="issued">Emitida</MenuItem>
                    <MenuItem value="cancelled">Cancelada</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Paper>
        </Grid>
      </Grid>

      {/* Email dialog */}
      <Dialog open={emailOpen} onClose={() => setEmailOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Enviar Factura por Email</DialogTitle>
        <DialogContent>
          {emailError && <Alert severity="error" sx={{ mb: 2 }}>{emailError}</Alert>}
          {emailSuccess && <Alert severity="success" sx={{ mb: 2 }}>{emailSuccess}</Alert>}
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            La factura <strong>{bill.billCode}</strong> se enviará como PDF adjunto al email indicado.
            {!bill.clientEmailSnapshot && (
              <Box component="span" sx={{ color: "warning.main" }}>
                {" "}El perfil del cliente no tiene email — ingrese uno manualmente.
              </Box>
            )}
          </Typography>
          <TextField
            fullWidth
            label="Email del destinatario *"
            type="email"
            value={emailAddress}
            onChange={(e) => { setEmailAddress(e.target.value); setEmailError(""); }}
            placeholder="cliente@correo.com"
            disabled={emailSending}
            helperText={bill.clientEmailSnapshot ? `Email del cliente: ${bill.clientEmailSnapshot}` : ""}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setEmailOpen(false)} disabled={emailSending}>Cancelar</Button>
          <Button
            variant="contained"
            startIcon={emailSending ? <CircularProgress size={16} /> : <Email />}
            onClick={handleSendEmail}
            disabled={emailSending || !!emailSuccess}
          >
            {emailSending ? "Enviando…" : emailSuccess ? "Enviado ✓" : "Enviar"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
