"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Box, Typography, TextField, Button, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, IconButton, Tooltip, Chip, Fab,
  InputAdornment, Alert, CircularProgress, Select, MenuItem, FormControl,
  InputLabel, Dialog, DialogTitle, DialogContent, DialogActions,
  Autocomplete,
} from "@mui/material";
import { Add, Search, Visibility, Delete, Print } from "@mui/icons-material";
import { useAuth } from "@/components/ui/AuthProvider";
import { apiFetch } from "@/hooks/useApi";
import type { Ticket, Client, Product } from "@/types";
import TicketForm from "@/components/tickets/TicketForm";

const STATUS_LABELS: Record<string, string> = { open: "Abierto", paid: "Pagado", cancelled: "Cancelado" };
const STATUS_COLORS: Record<string, "warning" | "success" | "default"> = {
  open: "warning", paid: "success", cancelled: "default",
};

export default function TicketsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (statusFilter) params.set("status", statusFilter);
      const data = await apiFetch<{ tickets: Ticket[] }>(`/api/tickets?${params}`);
      setTickets(data.tickets);
    } catch {
      setError("Error al cargar tickets");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleteLoading(true);
    try {
      await apiFetch(`/api/tickets/${deleteId}`, { method: "DELETE" });
      setDeleteId(null);
      fetchTickets();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al eliminar");
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>Tickets</Typography>
          <Typography variant="body2" color="text.secondary">Gestión de servicios y cobros</Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setFormOpen(true)}
          sx={{ display: { xs: "none", sm: "flex" } }}
        >
          Nuevo Ticket
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>{error}</Alert>}

      <Paper sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
          <TextField
            placeholder="Buscar por código NVL..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchTickets()}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search /></InputAdornment> } }}
            size="small"
            sx={{ flex: 1, minWidth: 200 }}
          />
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel>Estado</InputLabel>
            <Select
              value={statusFilter}
              label="Estado"
              onChange={(e) => setStatusFilter(e.target.value)}
              sx={{ borderRadius: 3 }}
            >
              <MenuItem value="">Todos</MenuItem>
              <MenuItem value="open">Abierto</MenuItem>
              <MenuItem value="paid">Pagado</MenuItem>
              <MenuItem value="cancelled">Cancelado</MenuItem>
            </Select>
          </FormControl>
          <Button variant="outlined" onClick={fetchTickets}>Filtrar</Button>
        </Box>
      </Paper>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Ticket</TableCell>
              <TableCell>Cliente</TableCell>
              <TableCell>Producto / Servicio</TableCell>
              <TableCell align="right">Precio</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><CircularProgress /></TableCell></TableRow>
            ) : tickets.length === 0 ? (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4, color: "text.secondary" }}>Sin tickets</TableCell></TableRow>
            ) : (
              tickets.map((t) => (
                <TableRow key={t.id} hover>
                  <TableCell>
                    <Chip label={t.ticketCode} color="primary" size="small" variant="outlined" />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>{t.clientName}</Typography>
                    {t.clientNumber && (
                      <Typography variant="caption" color="text.secondary">#{t.clientNumber}</Typography>
                    )}
                  </TableCell>
                  <TableCell>{t.productNameSnapshot}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>${t.productPriceSnapshot.toFixed(2)}</TableCell>
                  <TableCell>
                    <Typography variant="body2">{new Date(t.createdAt).toLocaleDateString("es-MX")}</Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={STATUS_LABELS[t.status]}
                      color={STATUS_COLORS[t.status]}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Ver detalle">
                      <IconButton size="small" onClick={() => router.push(`/tickets/${t.id}`)}>
                        <Visibility fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {user?.role === "admin" && (
                      <Tooltip title="Eliminar">
                        <IconButton size="small" color="error" onClick={() => setDeleteId(t.id)}>
                          <Delete fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Fab
        color="primary"
        sx={{ position: "fixed", bottom: 24, right: 24, display: { sm: "none" } }}
        onClick={() => setFormOpen(true)}
      >
        <Add />
      </Fab>

      <TicketForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => { setFormOpen(false); fetchTickets(); }}
      />

      <Dialog open={deleteId !== null} onClose={() => setDeleteId(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Eliminar Ticket</DialogTitle>
        <DialogContent>
          <Typography>
            ¿Está seguro? Se eliminarán todos los pagos asociados a este ticket.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteId(null)}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={handleDelete} disabled={deleteLoading}>
            {deleteLoading ? <CircularProgress size={20} /> : "Eliminar"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
