"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Box, Typography, TextField, Button, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, IconButton, Tooltip, Chip, Fab,
  InputAdornment, Alert, CircularProgress, Dialog, DialogTitle,
  DialogContent, DialogActions, Autocomplete, Select, MenuItem,
  FormControl, InputLabel,
} from "@mui/material";
import { Add, Search, Visibility, PictureAsPdf } from "@mui/icons-material";
import { useAuth } from "@/components/ui/AuthProvider";
import { apiFetch } from "@/hooks/useApi";
import type { Bill, Client, Ticket } from "@/types";
import BillForm from "@/components/bills/BillForm";

const STATUS_LABELS: Record<string, string> = { draft: "Borrador", issued: "Emitida", cancelled: "Cancelada" };
const STATUS_COLORS: Record<string, "warning" | "success" | "default"> = { draft: "warning", issued: "success", cancelled: "default" };

export default function BillsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [bills, setBills] = useState<Bill[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState("");

  const fetchBills = useCallback(async () => {
    setLoading(true);
    try {
      const url = search.trim() ? `/api/bills?q=${encodeURIComponent(search.trim())}` : "/api/bills";
      const data = await apiFetch<{ bills: Bill[] }>(url);
      setBills(data.bills);
    } catch {
      setError("Error al cargar facturas");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => { fetchBills(); }, [fetchBills]);

  const downloadPdf = async (billId: number, billCode: string) => {
    try {
      const res = await fetch(`/api/bills/${billId}/pdf`);
      if (!res.ok) throw new Error("Error al generar PDF");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${billCode}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al descargar PDF");
    }
  };

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>Facturas</Typography>
          <Typography variant="body2" color="text.secondary">Gestión de facturas y comprobantes</Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => setFormOpen(true)} sx={{ display: { xs: "none", sm: "flex" } }}>
          Nueva Factura
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>{error}</Alert>}

      <Paper sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: "flex", gap: 1 }}>
          <TextField
            fullWidth
            placeholder="Buscar por código FL, cliente o ticket..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchBills()}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search /></InputAdornment> } }}
            size="small"
          />
          <Button variant="outlined" onClick={fetchBills}>Buscar</Button>
          {search && <Button variant="text" onClick={() => { setSearch(""); }}>Limpiar</Button>}
        </Box>
      </Paper>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Factura</TableCell>
              <TableCell>Ticket</TableCell>
              <TableCell>Cliente</TableCell>
              <TableCell>Producto</TableCell>
              <TableCell align="right">Total</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4 }}><CircularProgress /></TableCell></TableRow>
            ) : bills.length === 0 ? (
              <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4, color: "text.secondary" }}>Sin facturas</TableCell></TableRow>
            ) : (
              bills.map((bill) => (
                <TableRow key={bill.id} hover>
                  <TableCell><Chip label={bill.billCode} color="secondary" size="small" variant="outlined" /></TableCell>
                  <TableCell><Chip label={bill.ticketCodeSnapshot} color="primary" size="small" variant="outlined" /></TableCell>
                  <TableCell>{bill.clientNameSnapshot}</TableCell>
                  <TableCell>{bill.productNameSnapshot}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>${bill.totalAmount.toFixed(2)}</TableCell>
                  <TableCell><Chip label={STATUS_LABELS[bill.status]} color={STATUS_COLORS[bill.status]} size="small" /></TableCell>
                  <TableCell>{new Date(bill.createdAt).toLocaleDateString("es-MX")}</TableCell>
                  <TableCell align="right">
                    <Tooltip title="Ver detalle"><IconButton size="small" onClick={() => router.push(`/bills/${bill.id}`)}><Visibility fontSize="small" /></IconButton></Tooltip>
                    <Tooltip title="Descargar PDF"><IconButton size="small" color="primary" onClick={() => downloadPdf(bill.id, bill.billCode)}><PictureAsPdf fontSize="small" /></IconButton></Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Fab color="primary" sx={{ position: "fixed", bottom: 24, right: 24, display: { sm: "none" } }} onClick={() => setFormOpen(true)}><Add /></Fab>

      <BillForm open={formOpen} onClose={() => setFormOpen(false)} onSaved={() => { setFormOpen(false); fetchBills(); }} />
    </Box>
  );
}
