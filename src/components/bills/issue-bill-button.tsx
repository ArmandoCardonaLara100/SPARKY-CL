"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Loader2 } from "lucide-react";
import { issueBillAction } from "@/app/(app)/bills/actions";
import { Button } from "@/components/ui/button";

export function IssueBillButton({ id }: { id: number }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const onIssue = () => {
    startTransition(async () => {
      const res = await issueBillAction(id);
      if (res.error) { toast.error(res.error); return; }
      toast.success("Factura emitida");
      router.refresh();
    });
  };

  return (
    <Button onClick={onIssue} disabled={pending}>
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
      Emitir
    </Button>
  );
}
