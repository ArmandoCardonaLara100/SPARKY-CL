"use client";
import { useState, useEffect } from "react";
import {
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, Button,
  Grid, Typography, Alert, CircularProgress, Autocomplete, FormControl,
  InputLabel, Select, MenuItem, IconButton, Box, Divider, Tooltip, Paper,
} from "@mui/material";
import { Close, Add, Delete } from "@mui/icons-material";
import { apiFetch } from "@/hooks/useApi";
import type { Client, Product } from "@/types";

interface Props {
  open: boolean;
  preselectedClientId?: number;
  onClose: () => void;
  onSaved: () => void;
}

/** One product line — quantity is always 1, price comes from the catalog */
interface LineItem {
  productId: number | null; // null = not yet selected
}

/** Current date-time in León, Gto (America/Mexico_City) as datetime-local string */
function mexicoCityNow(): string {
  return new Date().toLocaleString("sv-SE", { timeZone: "America/Mexico_City" }).slice(0, 16);
}

const blankLine = (): LineItem => ({ productId: null });

export default function TicketForm({ open, preselectedClientId, onClose, onSaved }: Props) {
  const [clientOptions, setClientOptions] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [lines, setLines] = useState<LineItem[]>([blankLine()]);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [notes, setNotes] = useState("");
  const [ticketDate, setTicketDate] = useState(mexicoCityNow());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    apiFetch<{ products: Product[] }>("/api/products")
      .then((d) => setProducts(d.products))
      .catch(() => {});
    setLines([blankLine()]);
    setDiscountPercent(0);
    setNotes("");
    setTicketDate(mexicoCityNow());
    setError("");
    if (preselectedClientId) {
      apiFetch<{ client: Client }>(`/api/clients/${preselectedClientId}`)
        .then((d) => setSelectedClient(d.client))
        .catch(() => {});
    } else {
      setSelectedClient(null);
    }
  }, [open, preselectedClientId]);

  const searchClients = async (q: string) => {
    if (!q.trim()) return;
    const data = await apiFetch<{ clients: Client[] }>(`/api/clients?q=${encodeURIComponent(q)}`);
    setClientOptions(data.clients);
  };

  const selectProduct = (idx: number, productId: number | null) =>
    setLines((prev) => prev.map((l, i) => (i === idx ? { productId } : l)));

  const addLine = () => setLines((prev) => [...prev, blankLine()]);
  const removeLine = (idx: number) => setLines((prev) => prev.filter((_, i) => i !== idx));

  // Helpers
  const productMap = new Map(products.map((p) => [p.id, p]));
  const linePrices = lines.map((l) => (l.productId !== null ? (productMap.get(l.productId)?.price ?? 0) : 0));
  const subtotal = linePrices.reduce((s, v) => s + v, 0);
  const disc = Math.min(100, Math.max(0, discountPercent || 0));
  const discountAmt = subtotal * (disc / 100);
  const total = subtotal - discountAmt;

  const handleSave = async () => {
    if (!selectedClient) { setError("Seleccione un cliente"); return; }

    const validLines = lines.filter((l) => l.productId !== null && productMap.has(l.productId!));
    if (validLines.length === 0) { setError("Seleccione al menos un producto"); return; }

    setSaving(true);
    setError("");
    try {
      await apiFetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: selectedClient.id,
          items: validLines.map((l) => {
            const p = productMap.get(l.productId!)!;
            return { productId: p.id, productName: p.name, unitPrice: p.price, quantity: 1 };
          }),
          discountPercent: disc,
          notes: notes.trim() || undefined,
          ticketDate,
        }),
      });
      onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al crear ticket");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontWeight: 700 }}>
        Nuevo Ticket
        <IconButton size="small" onClick={onClose}><Close /></IconButton>
      </DialogTitle>

      <DialogContent dividers>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Grid container spacing={2.5}>

          {/* Client */}
          <Grid size={{ xs: 12 }}>
            <Autocomplete
              options={clientOptions}
              value={selectedClient}
              onChange={(_, v) => setSelectedClient(v)}
              onInputChange={(_, v) => { if (v) searchClients(v); }}
              getOptionLabel={(o) => `${o.name} (#${o.clientNumber})`}
              isOptionEqualToValue={(o, v) => o.id === v.id}
              noOptionsText="Sin resultados — escriba para buscar"
              disabled={!!preselectedClientId}
              renderInput={(params) => (
                <TextField {...params} label="Cliente *" placeholder="Buscar por nombre o número..." />
              )}
            />
          </Grid>

          {/* Product lines */}
          <Grid size={{ xs: 12 }}>
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.5 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }} color="primary.dark">
                Productos / Servicios
              </Typography>
              <Button size="small" startIcon={<Add />} onClick={addLine} variant="outlined">
                Agregar producto
              </Button>
            </Box>

            {/* Column headers */}
            <Grid container spacing={1} sx={{ mb: 0.5, px: 0.5 }}>
              <Grid size={{ xs: 7 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>Producto *</Typography>
              </Grid>
              <Grid size={{ xs: 4 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>Precio</Typography>
              </Grid>
              <Grid size={{ xs: 1 }} />
            </Grid>

            {lines.map((line, idx) => {
              const prod = line.productId !== null ? productMap.get(line.productId) : undefined;
              return (
                <Grid container spacing={1} key={idx} sx={{ mb: 1, alignItems: "center" }}>

                  {/* Product selector — value is string to avoid TS number/string comparison */}
                  <Grid size={{ xs: 7 }}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Seleccionar producto *</InputLabel>
                      <Select
                        label="Seleccionar producto *"
                        value={line.productId !== null ? String(line.productId) : ""}
                        onChange={(e) =>
                          selectProduct(idx, e.target.value === "" ? null : Number(e.target.value))
                        }
                        sx={{ borderRadius: 2 }}
                      >
                        {products.map((p) => (
                          <MenuItem key={p.id} value={String(p.id)}>
                            <Box sx={{ display: "flex", justifyContent: "space-between", width: "100%", gap: 2 }}>
                              <span>{p.name}</span>
                              <span style={{ fontWeight: 600, opacity: 0.65 }}>${p.price.toFixed(2)}</span>
                            </Box>
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  {/* Price — read-only */}
                  <Grid size={{ xs: 4 }}>
                    <Paper variant="outlined" sx={{ px: 1.5, py: 1.1, borderRadius: 2, bgcolor: "background.default" }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: prod ? "primary.dark" : "text.disabled" }}>
                        {prod ? `$${prod.price.toFixed(2)}` : "—"}
                      </Typography>
                    </Paper>
                  </Grid>

                  {/* Remove */}
                  <Grid size={{ xs: 1 }}>
                    {lines.length > 1 && (
                      <Tooltip title="Quitar">
                        <IconButton size="small" color="error" onClick={() => removeLine(idx)}>
                          <Delete fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Grid>
                </Grid>
              );
            })}
          </Grid>

          {/* Discount + totals */}
          <Grid size={{ xs: 12 }}>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth size="small" label="Descuento (%)" type="number"
                  value={discountPercent}
                  onChange={(e) =>
                    setDiscountPercent(Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)))
                  }
                  slotProps={{ htmlInput: { min: 0, max: 100, step: 1 } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 8 }}>
                <Box sx={{ bgcolor: "background.default", borderRadius: 2, p: 1.5 }}>
                  {disc > 0 && (
                    <>
                      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
                        <Typography variant="body2" color="text.secondary">Subtotal</Typography>
                        <Typography variant="body2">${subtotal.toFixed(2)}</Typography>
                      </Box>
                      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
                        <Typography variant="body2" color="text.secondary">Descuento ({disc}%)</Typography>
                        <Typography variant="body2" color="error.main">−${discountAmt.toFixed(2)}</Typography>
                      </Box>
                      <Divider sx={{ my: 0.75 }} />
                    </>
                  )}
                  <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Total</Typography>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }} color="primary.dark">
                      ${total.toFixed(2)}
                    </Typography>
                  </Box>
                </Box>
              </Grid>
            </Grid>
          </Grid>

          {/* Notes + date */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth label="Notas (opcional)" multiline rows={2}
              value={notes} onChange={(e) => setNotes(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth label="Fecha del ticket" type="datetime-local"
              value={ticketDate}
              onChange={(e) => setTicketDate(e.target.value)}
              helperText="Zona horaria: León, Gto. (MX)"
            />
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions sx={{ p: 2.5 }}>
        <Button onClick={onClose} disabled={saving}>Cancelar</Button>
        <Button variant="contained" onClick={handleSave} disabled={saving}>
          {saving ? <CircularProgress size={20} /> : "Crear Ticket"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
