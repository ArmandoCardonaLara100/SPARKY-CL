"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { userFormSchema, type UserFormInput } from "@/lib/schemas";
import { createUserAction, updateUserAction } from "@/app/(app)/users/actions";
import type { Profile, UserRole } from "@/types/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function UserForm({
  user,
  trigger,
}: {
  user?: Profile;
  trigger: React.ReactElement;
}) {
  const isEdit = Boolean(user);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<UserFormInput>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      username: user?.username ?? "",
      display_name: user?.display_name ?? "",
      password: "",
      role: user?.role ?? "employee",
    },
  });
  const role = watch("role");

  const onSubmit = (values: UserFormInput) => {
    startTransition(async () => {
      const res = user
        ? await updateUserAction(user.id, {
            display_name: values.display_name,
            role: values.role,
            password: values.password || undefined,
          })
        : await createUserAction(values);
      if (res.error) { toast.error(res.error); return; }
      toast.success(user ? "Usuario actualizado" : "Usuario creado");
      setOpen(false);
      if (!user) reset();
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{user ? "Editar Usuario" : "Nuevo Usuario"}</DialogTitle>
          {user && (
            <DialogDescription>
              Deja la contraseña en blanco para mantenerla sin cambios.
            </DialogDescription>
          )}
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">Usuario *</Label>
            <Input id="username" {...register("username")} disabled={isEdit} />
            {errors.username && (
              <p className="text-xs text-destructive">{errors.username.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="display_name">Nombre para mostrar *</Label>
            <Input id="display_name" {...register("display_name")} />
            {errors.display_name && (
              <p className="text-xs text-destructive">{errors.display_name.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">{isEdit ? "Nueva contraseña" : "Contraseña *"}</Label>
            <Input id="password" type="password" {...register("password")} />
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>Rol</Label>
            <Select value={role} onValueChange={(v) => setValue("role", v as UserRole)}>
              <SelectTrigger>
                <SelectValue>
                  {(v: UserRole) => (v === "admin" ? "Administrador" : "Empleado")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="employee">Empleado</SelectItem>
                <SelectItem value="admin">Administrador</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {user ? "Guardar" : "Crear"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
