"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/components/ui/AuthProvider";
import { useRouter } from "next/navigation";
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, Alert, CircularProgress,
  Chip, Select, MenuItem, FormControl, InputLabel, Tooltip,
} from "@mui/material";
import { Add, Edit } from "@mui/icons-material";
import { apiFetch } from "@/hooks/useApi";

interface User {
  id: number;
  username: string;
  role: "admin" | "employee";
  displayName: string;
  isActive: boolean;
  createdAt: string;
}

export default function UsersPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [form, setForm] = useState({ username: "", displayName: "", password: "", role: "employee" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user?.role !== "admin") { router.replace("/clients"); return; }
    fetchUsers();
  }, [user]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ users: User[] }>("/api/users");
      setUsers(data.users);
    } catch { setError("Error al cargar usuarios"); }
    finally { setLoading(false); }
  };

  const openForm = (u?: User) => {
    setEditUser(u || null);
    setForm({ username: u?.username || "", displayName: u?.displayName || "", password: "", role: u?.role || "employee" });
    setError("");
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!form.displayName.trim()) { setError("Nombre requerido"); return; }
    if (!editUser && !form.password) { setError("Contraseña requerida para nuevo usuario"); return; }
    setSaving(true);
    setError("");
    try {
      if (editUser) {
        const body: Record<string, string> = { displayName: form.displayName.trim(), role: form.role };
        if (form.password) body.password = form.password;
        await apiFetch(`/api/users/${editUser.id}`, {
          method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } else {
        await apiFetch("/api/users", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: form.username.trim(), displayName: form.displayName.trim(), password: form.password, role: form.role }),
        });
      }
      setFormOpen(false);
      fetchUsers();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>Usuarios</Typography>
          <Typography variant="body2" color="text.secondary">Gestión de accesos al sistema</Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => openForm()}>Nuevo Usuario</Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Usuario</TableCell>
              <TableCell>Nombre</TableCell>
              <TableCell>Rol</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Creado</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}><CircularProgress /></TableCell></TableRow>
            ) : (
              users.map((u) => (
                <TableRow key={u.id} hover>
                  <TableCell sx={{ fontFamily: "monospace" }}>{u.username}</TableCell>
                  <TableCell sx={{ fontWeight: 500 }}>{u.displayName}</TableCell>
                  <TableCell>
                    <Chip label={u.role === "admin" ? "Admin" : "Empleado"} color={u.role === "admin" ? "primary" : "default"} size="small" />
                  </TableCell>
                  <TableCell>
                    <Chip label={u.isActive ? "Activo" : "Inactivo"} color={u.isActive ? "success" : "default"} size="small" />
                  </TableCell>
                  <TableCell>{new Date(u.createdAt).toLocaleDateString("es-MX")}</TableCell>
                  <TableCell align="right">
                    <Tooltip title="Editar"><IconButton size="small" onClick={() => openForm(u)}><Edit fontSize="small" /></IconButton></Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={formOpen} onClose={() => setFormOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>{editUser ? "Editar Usuario" : "Nuevo Usuario"}</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {!editUser && (
            <TextField
              fullWidth label="Nombre de Usuario *" value={form.username}
              onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
              sx={{ mt: 1, mb: 2 }} slotProps={{ htmlInput: { autoCapitalize: "none" } }}
            />
          )}
          <TextField fullWidth label="Nombre Completo *" value={form.displayName} onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))} sx={{ mb: 2 }} />
          <TextField
            fullWidth label={editUser ? "Nueva Contraseña (dejar vacío para no cambiar)" : "Contraseña *"}
            type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            sx={{ mb: 2 }}
          />
          <FormControl fullWidth>
            <InputLabel>Rol</InputLabel>
            <Select value={form.role} label="Rol" onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} sx={{ borderRadius: 3 }}>
              <MenuItem value="employee">Empleado</MenuItem>
              <MenuItem value="admin">Administrador</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setFormOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? <CircularProgress size={20} /> : editUser ? "Guardar" : "Crear"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
