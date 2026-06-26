"use client";
import { useState, useEffect } from "react";
import {
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, Button,
  Grid, Typography, Alert, CircularProgress, Autocomplete, IconButton, Box,
} from "@mui/material";
import { Close } from "@mui/icons-material";
import { apiFetch } from "@/hooks/useApi";
import type { Client, Ticket } from "@/types";

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export default function BillForm({ open, onClose, onSaved }: Props) {
  const [clients, setClients] = useState<Client[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [invoiceIssuerName, setInvoiceIssuerName] = useState("");
  const [invoiceReceiverName, setInvoiceReceiverName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setSelectedClient(null);
      setSelectedTicket(null);
      setTickets([]);
      setInvoiceIssuerName("");
      setInvoiceReceiverName("");
      setError("");
    }
  }, [open]);

  const searchClients = async (q: string) => {
    if (!q.trim()) return;
    const data = await apiFetch<{ clients: Client[] }>(`/api/clients?q=${encodeURIComponent(q)}`);
    setClients(data.clients);
  };

  const onClientChange = async (client: Client | null) => {
    setSelectedClient(client);
    setSelectedTicket(null);
    if (client) {
      const data = await apiFetch<{ tickets: Ticket[] }>(`/api/tickets?clientId=${client.id}`);
      setTickets(data.tickets.filter((t) => t.status !== "cancelled"));
    } else {
      setTickets([]);
    }
  };

  const handleSave = async () => {
    if (!selectedTicket) { setError("Seleccione un ticket"); return; }
    setLoading(true);
    setError("");
    try {
      await apiFetch("/api/bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketId: selectedTicket.id,
          invoiceIssuerName,
          invoiceReceiverName,
        }),
      });
      onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al crear factura");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontWeight: 700 }}>
        Nueva Factura
        <IconButton size="small" onClick={onClose}><Close /></IconButton>
      </DialogTitle>
      <DialogContent dividers>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Grid container spacing={2}>
          <Grid size={{ xs: 12 }}>
            <Autocomplete
              options={clients}
              value={selectedClient}
              onChange={(_, v) => onClientChange(v)}
              onInputChange={(_, v) => searchClients(v)}
              getOptionLabel={(o) => `${o.name} (#${o.clientNumber})`}
              renderInput={(params) => <TextField {...params} label="Cliente *" placeholder="Buscar cliente..." />}
              isOptionEqualToValue={(o, v) => o.id === v.id}
              noOptionsText="Escriba para buscar"
            />
          </Grid>

          {selectedClient && (
            <Grid size={{ xs: 12 }}>
              <Autocomplete
                options={tickets}
                value={selectedTicket}
                onChange={(_, v) => setSelectedTicket(v)}
                getOptionLabel={(o) => `${o.ticketCode} — ${o.productNameSnapshot} ($${o.productPriceSnapshot.toFixed(2)})`}
                renderInput={(params) => <TextField {...params} label="Ticket *" />}
                isOptionEqualToValue={(o, v) => o.id === v.id}
                noOptionsText="Sin tickets disponibles"
              />
            </Grid>
          )}

          {selectedTicket && (
            <Grid size={{ xs: 12 }}>
              <Box sx={{ bgcolor: "background.default", borderRadius: 2, p: 2 }}>
                <Typography variant="body2" color="text.secondary">Producto/Servicio</Typography>
                <Typography sx={{ fontWeight: 600 }}>{selectedTicket.productNameSnapshot}</Typography>
                <Typography variant="h6" color="primary.main" sx={{ fontWeight: 700 }}>${selectedTicket.productPriceSnapshot.toFixed(2)}</Typography>
              </Box>
            </Grid>
          )}

          <Grid size={{ xs: 12 }}>
            <TextField fullWidth label="Nombre Emisor Factura (opcional)" value={invoiceIssuerName} onChange={(e) => setInvoiceIssuerName(e.target.value)} helperText="Nombre que aparecerá en la factura como emisor" />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <TextField fullWidth label="Nombre Receptor Factura (opcional)" value={invoiceReceiverName} onChange={(e) => setInvoiceReceiverName(e.target.value)} helperText="Nombre que aparecerá en la factura como receptor" />
          </Grid>
        </Grid>
        <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: "block" }}>
          Los datos del emisor (RFC, dirección, régimen fiscal) pueden completarse después en el detalle de la factura.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ p: 2.5 }}>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" onClick={handleSave} disabled={loading}>
          {loading ? <CircularProgress size={20} /> : "Crear Factura"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
