"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

const TZ = "America/Mexico_City";

export function LiveClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Avoid hydration mismatch — render nothing until mounted on the client.
  if (!now) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Clock className="h-4 w-4" />
      </div>
    );
  }

  const time = now.toLocaleTimeString("es-MX", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const date = now.toLocaleDateString("es-MX", {
    timeZone: TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <Clock className="h-4 w-4" />
      <span className="font-mono font-medium tabular-nums text-foreground">{time}</span>
      <span className="hidden capitalize sm:inline">· {date}</span>
    </div>
  );
}
