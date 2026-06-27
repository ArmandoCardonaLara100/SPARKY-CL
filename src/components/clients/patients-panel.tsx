"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2, Loader2, UserRound } from "lucide-react";
import { patientSchema, type PatientInput } from "@/lib/schemas";
import { addPatientAction, deletePatientAction } from "@/app/(app)/clients/actions";
import type { Patient } from "@/types/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function PatientsPanel({
  clientId,
  patients,
}: {
  clientId: number;
  patients: Patient[];
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PatientInput>({ resolver: zodResolver(patientSchema) });

  const onAdd = (values: PatientInput) => {
    startTransition(async () => {
      const res = await addPatientAction(clientId, values);
      if (res.error) { toast.error(res.error); return; }
      toast.success("Paciente agregado");
      reset();
      setOpen(false);
      router.refresh();
    });
  };

  const onDelete = (patientId: number) => {
    startTransition(async () => {
      const res = await deletePatientAction(clientId, patientId);
      if (res.error) { toast.error(res.error); return; }
      toast.success("Paciente eliminado");
      router.refresh();
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Pacientes</h3>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button size="sm" variant="outline" />}>
            <Plus className="h-4 w-4" />
            Agregar
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Nuevo Paciente</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onAdd)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="patient-name">Nombre *</Label>
                <Input id="patient-name" {...register("name")} />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="patient-notes">Notas</Label>
                <Textarea id="patient-notes" {...register("notes")} />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={pending}>
                  {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Agregar
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {patients.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin pacientes registrados.</p>
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {patients.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-4 py-3">
              <UserRound className="h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{p.name}</p>
                {p.notes && (
                  <p className="truncate text-xs text-muted-foreground">{p.notes}</p>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="text-destructive hover:text-destructive"
                onClick={() => onDelete(p.id)}
                disabled={pending}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
