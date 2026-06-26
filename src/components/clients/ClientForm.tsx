"use client";
import { useState, useEffect } from "react";
import {
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, Button,
  Grid, Typography, Box, Divider, IconButton, List, ListItem, ListItemText,
  Alert, CircularProgress, Select, MenuItem, FormControl, InputLabel,
} from "@mui/material";
import { Add, Delete, Close } from "@mui/icons-material";
import { apiFetch } from "@/hooks/useApi";
import type { Client, Patient } from "@/types";
import { REGIMEN_FISCAL_OPTIONS } from "@/types";

interface Props {
  open: boolean;
  client: Client | null;
  onClose: () => void;
  onSaved: () => void;
}

interface PatientInput {
  id?: number;
  name: string;
  notes: string;
}

export default function ClientForm({ open, client, onClose, onSaved }: Props) {
  const [form, setForm] = useState({
    name: "", location: "", email: "", phone: "",
    curp: "", codigoPostal: "", regimenFiscal: "",
  });
  const [patients, setPatients] = useState<PatientInput[]>([]);
  const [existingPatients, setExistingPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      if (client) {
        setForm({
          name: client.name || "",
          location: client.location || "",
          email: client.email || "",
          phone: client.phone || "",
          curp: client.curp || "",
          codigoPostal: client.codigoPostal || "",
          regimenFiscal: client.regimenFiscal || "",
        });
        apiFetch<{ patients: Patient[] }>(`/api/clients/${client.id}/patients`)
          .then((d) => setExistingPatients(d.patients))
          .catch(() => {});
      } else {
        setForm({ name: "", location: "", email: "", phone: "", curp: "", codigoPostal: "", regimenFiscal: "" });
        setExistingPatients([]);
      }
      setPatients([]);
      setError("");
    }
  }, [open, client]);

  const handleSave = async () => {
    if (!form.name.trim()) { setError("El nombre es requerido"); return; }
    setLoading(true);
    setError("");
    try {
      let clientId: number;
      if (client) {
        const data = await apiFetch<{ client: Client }>(`/api/clients/${client.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        clientId = data.client.id;
      } else {
        const data = await apiFetch<{ client: Client }>("/api/clients", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        clientId = data.client.id;
      }

      for (const p of patients) {
        if (p.name.trim()) {
          await apiFetch(`/api/clients/${clientId}/patients`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: p.name.trim(), notes: p.notes.trim() }),
          });
        }
      }

      onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setLoading(false);
    }
  };

  const addPatient = () => setPatients([...patients, { name: "", notes: "" }]);
  const removePatient = (i: number) => setPatients(patients.filter((_, idx) => idx !== i));
  const updatePatient = (i: number, field: "name" | "notes", value: string) => {
    setPatients(patients.map((p, idx) => idx === i ? { ...p, [field]: value } : p));
  };

  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontWeight: 700 }}>
        {client ? "Editar Cliente" : "Nuevo Cliente"}
        <IconButton size="small" onClick={onClose}><Close /></IconButton>
      </DialogTitle>
      <DialogContent dividers>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 700 }} gutterBottom>
          Información General
        </Typography>
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth label="Nombre *" {...field("name")} required />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth label="Teléfono" {...field("phone")} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth label="Email" type="email" {...field("email")} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth label="Ubicación" {...field("location")} />
          </Grid>
        </Grid>

        <Divider sx={{ mb: 2 }} />
        <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 700 }} gutterBottom>
          Datos de Facturación (México)
        </Typography>
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth label="CURP" {...field("curp")} slotProps={{ htmlInput: { style: { textTransform: "uppercase" } } }} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth label="Código Postal" {...field("codigoPostal")} />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <FormControl fullWidth>
              <InputLabel>Régimen Fiscal</InputLabel>
              <Select
                value={form.regimenFiscal}
                label="Régimen Fiscal"
                onChange={(e) => setForm((f) => ({ ...f, regimenFiscal: e.target.value }))}
                sx={{ borderRadius: 3 }}
              >
                <MenuItem value=""><em>Sin especificar</em></MenuItem>
                {REGIMEN_FISCAL_OPTIONS.map((opt) => (
                  <MenuItem key={opt.code} value={opt.code}>{opt.label}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>

        {existingPatients.length > 0 && (
          <>
            <Divider sx={{ mb: 2 }} />
            <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 700 }} gutterBottom>
              Pacientes Registrados
            </Typography>
            <List dense sx={{ mb: 2, bgcolor: "background.default", borderRadius: 2 }}>
              {existingPatients.map((p) => (
                <ListItem key={p.id}>
                  <ListItemText primary={p.name} secondary={p.notes || undefined} />
                </ListItem>
              ))}
            </List>
          </>
        )}

        <Divider sx={{ mb: 2 }} />
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
          <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 700 }}>
            {client ? "Agregar Nuevos Pacientes" : "Pacientes"}
          </Typography>
          <Button size="small" startIcon={<Add />} onClick={addPatient}>Agregar</Button>
        </Box>
        {patients.map((p, i) => (
          <Box key={i} sx={{ display: "flex", gap: 1, mb: 1, alignItems: "flex-start" }}>
            <TextField
              label="Nombre del paciente"
              value={p.name}
              onChange={(e) => updatePatient(i, "name", e.target.value)}
              size="small"
              sx={{ flex: 2 }}
            />
            <TextField
              label="Notas (opcional)"
              value={p.notes}
              onChange={(e) => updatePatient(i, "notes", e.target.value)}
              size="small"
              sx={{ flex: 2 }}
            />
            <IconButton size="small" color="error" onClick={() => removePatient(i)} sx={{ mt: 0.5 }}>
              <Delete fontSize="small" />
            </IconButton>
          </Box>
        ))}
        {patients.length === 0 && !client && (
          <Typography variant="body2" color="text.secondary" sx={{ ml: 0.5 }}>
            Haga clic en "Agregar" para registrar pacientes
          </Typography>
        )}
      </DialogContent>
      <DialogActions sx={{ p: 2.5 }}>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" onClick={handleSave} disabled={loading}>
          {loading ? <CircularProgress size={20} /> : client ? "Guardar Cambios" : "Crear Cliente"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
