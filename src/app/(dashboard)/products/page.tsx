"use client";
import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/components/ui/AuthProvider";
import { useRouter } from "next/navigation";
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, Alert, CircularProgress, Chip, Tooltip,
} from "@mui/material";
import { Add, Edit, Delete } from "@mui/icons-material";
import { apiFetch } from "@/hooks/useApi";
import type { Product } from "@/types";

export default function ProductsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [form, setForm] = useState({ name: "", price: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteId, setDeleteId] = useState<number | null>(null);

  useEffect(() => {
    if (user?.role !== "admin") { router.replace("/clients"); return; }
    fetchProducts();
  }, [user]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ products: Product[] }>("/api/products");
      setProducts(data.products);
    } catch { setError("Error al cargar productos"); }
    finally { setLoading(false); }
  }, []);

  const openForm = (product?: Product) => {
    setEditProduct(product || null);
    setForm({ name: product?.name || "", price: product?.price.toString() || "" });
    setError("");
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { setError("Nombre requerido"); return; }
    const price = parseFloat(form.price);
    if (isNaN(price) || price < 0) { setError("Precio inválido"); return; }
    setSaving(true);
    setError("");
    try {
      if (editProduct) {
        await apiFetch(`/api/products/${editProduct.id}`, {
          method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: form.name.trim(), price }),
        });
      } else {
        await apiFetch("/api/products", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: form.name.trim(), price }),
        });
      }
      setFormOpen(false);
      fetchProducts();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await apiFetch(`/api/products/${deleteId}`, { method: "DELETE" });
    setDeleteId(null);
    fetchProducts();
  };

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>Productos y Servicios</Typography>
          <Typography variant="body2" color="text.secondary">Catálogo de productos disponibles</Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => openForm()}>Nuevo Producto</Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Nombre</TableCell>
              <TableCell align="right">Precio</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={4} align="center" sx={{ py: 4 }}><CircularProgress /></TableCell></TableRow>
            ) : products.length === 0 ? (
              <TableRow><TableCell colSpan={4} align="center" sx={{ py: 4, color: "text.secondary" }}>Sin productos</TableCell></TableRow>
            ) : (
              products.map((p) => (
                <TableRow key={p.id} hover>
                  <TableCell sx={{ fontWeight: 500 }}>{p.name}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: "primary.main" }}>${p.price.toFixed(2)}</TableCell>
                  <TableCell><Chip label="Activo" color="success" size="small" /></TableCell>
                  <TableCell align="right">
                    <Tooltip title="Editar"><IconButton size="small" onClick={() => openForm(p)}><Edit fontSize="small" /></IconButton></Tooltip>
                    <Tooltip title="Desactivar"><IconButton size="small" color="error" onClick={() => setDeleteId(p.id)}><Delete fontSize="small" /></IconButton></Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={formOpen} onClose={() => setFormOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>{editProduct ? "Editar Producto" : "Nuevo Producto"}</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <TextField fullWidth label="Nombre *" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} sx={{ mt: 1, mb: 2 }} />
          <TextField fullWidth label="Precio *" type="number" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} slotProps={{ htmlInput: { min: 0, step: 0.01 }, input: { startAdornment: <Box component="span" sx={{ mr: 1, color: "text.secondary" }}>$</Box> } }} />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setFormOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? <CircularProgress size={20} /> : editProduct ? "Guardar" : "Crear"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={deleteId !== null} onClose={() => setDeleteId(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Desactivar Producto</DialogTitle>
        <DialogContent><Typography>¿Desactivar este producto? Ya no aparecerá en la lista de selección al crear tickets.</Typography></DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteId(null)}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={handleDelete}>Desactivar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
