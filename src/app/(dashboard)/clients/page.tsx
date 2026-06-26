"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Box, Typography, TextField, Button, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, IconButton, Tooltip, Dialog,
  DialogTitle, DialogContent, DialogActions, Alert, CircularProgress,
  Fab, InputAdornment, Chip,
} from "@mui/material";
import {
  Add, Search, AccountBalanceWallet, Edit, Delete, PersonAdd, Close,
} from "@mui/icons-material";
import { useAuth } from "@/components/ui/AuthProvider";
import { apiFetch } from "@/hooks/useApi";
import type { Client } from "@/types";
import ClientForm from "@/components/clients/ClientForm";

export default function ClientsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editClient, setEditClient] = useState<Client | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchClients = useCallback(async (q?: string) => {
    setLoading(true);
    try {
      const url = q ? `/api/clients?q=${encodeURIComponent(q)}` : "/api/clients";
      const data = await apiFetch<{ clients: Client[] }>(url);
      setClients(data.clients);
    } catch {
      setError("Error al cargar clientes");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchClients(search.trim() || undefined);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleteLoading(true);
    try {
      await apiFetch(`/api/clients/${deleteId}`, { method: "DELETE" });
      setDeleteId(null);
      fetchClients(search.trim() || undefined);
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
          <Typography variant="h4" sx={{ fontWeight: 700 }}>Clientes</Typography>
          <Typography variant="body2" color="text.secondary">
            Gestión de clientes y expedientes
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<PersonAdd />}
          onClick={() => { setEditClient(null); setFormOpen(true); }}
          sx={{ display: { xs: "none", sm: "flex" } }}
        >
          Nuevo Cliente
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>{error}</Alert>
      )}

      <Paper sx={{ p: 2, mb: 2 }}>
        <Box component="form" onSubmit={handleSearch} sx={{ display: "flex", gap: 1 }}>
          <TextField
            fullWidth
            placeholder="Buscar por nombre, número, teléfono o paciente..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            slotProps={{ input: {
              startAdornment: (
                <InputAdornment position="start"><Search /></InputAdornment>
              ),
            } }}
            size="small"
          />
          <Button type="submit" variant="outlined">Buscar</Button>
          {search && (
            <Button variant="text" onClick={() => { setSearch(""); fetchClients(); }}>
              Limpiar
            </Button>
          )}
        </Box>
      </Paper>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>No.</TableCell>
              <TableCell>Nombre</TableCell>
              <TableCell>Teléfono</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Ubicación</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <CircularProgress />
                </TableCell>
              </TableRow>
            ) : clients.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4, color: "text.secondary" }}>
                  {search ? "Sin resultados para la búsqueda" : "No hay clientes registrados"}
                </TableCell>
              </TableRow>
            ) : (
              clients.map((client) => (
                <TableRow key={client.id} hover>
                  <TableCell>
                    <Chip label={`#${client.clientNumber}`} size="small" color="primary" variant="outlined" />
                  </TableCell>
                  <TableCell sx={{ fontWeight: 500 }}>{client.name}</TableCell>
                  <TableCell>{client.phone || "—"}</TableCell>
                  <TableCell>{client.email || "—"}</TableCell>
                  <TableCell>{client.location || "—"}</TableCell>
                  <TableCell align="right">
                    <Tooltip title="Ver perfil">
                      <IconButton size="small" onClick={() => router.push(`/clients/${client.id}`)}>
                        <AccountBalanceWallet fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Editar">
                      <IconButton size="small" onClick={() => { setEditClient(client); setFormOpen(true); }}>
                        <Edit fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {user?.role === "admin" && (
                      <Tooltip title="Eliminar">
                        <IconButton size="small" color="error" onClick={() => setDeleteId(client.id)}>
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
        onClick={() => { setEditClient(null); setFormOpen(true); }}
      >
        <Add />
      </Fab>

      <ClientForm
        open={formOpen}
        client={editClient}
        onClose={() => setFormOpen(false)}
        onSaved={() => { setFormOpen(false); fetchClients(search.trim() || undefined); }}
      />

      <Dialog open={deleteId !== null} onClose={() => setDeleteId(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Eliminar Cliente</DialogTitle>
        <DialogContent>
          <Typography>
            ¿Está seguro? Se eliminarán todos los tickets y pagos de este cliente.
            Las facturas se mantendrán por cumplimiento legal.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteId(null)}>Cancelar</Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDelete}
            disabled={deleteLoading}
          >
            {deleteLoading ? <CircularProgress size={20} /> : "Eliminar"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
