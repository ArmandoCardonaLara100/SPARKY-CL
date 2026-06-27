"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { toggleProductAction } from "@/app/(app)/products/actions";
import { Button } from "@/components/ui/button";

export function ProductToggle({ id, isActive }: { id: number; isActive: boolean }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const onToggle = () => {
    startTransition(async () => {
      const res = await toggleProductAction(id, !isActive);
      if (res.error) { toast.error(res.error); return; }
      toast.success(isActive ? "Producto desactivado" : "Producto activado");
      router.refresh();
    });
  };

  return (
    <Button variant="ghost" size="sm" onClick={onToggle} disabled={pending}>
      {isActive ? "Desactivar" : "Activar"}
    </Button>
  );
}
