"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { toggleUserActiveAction } from "@/app/(app)/users/actions";
import { Button } from "@/components/ui/button";

export function UserToggle({
  id,
  isActive,
  disabled,
}: {
  id: string;
  isActive: boolean;
  disabled?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const onToggle = () => {
    startTransition(async () => {
      const res = await toggleUserActiveAction(id, !isActive);
      if (res.error) { toast.error(res.error); return; }
      toast.success(isActive ? "Usuario desactivado" : "Usuario activado");
      router.refresh();
    });
  };

  return (
    <Button variant="ghost" size="sm" onClick={onToggle} disabled={pending || disabled}>
      {isActive ? "Desactivar" : "Activar"}
    </Button>
  );
}
