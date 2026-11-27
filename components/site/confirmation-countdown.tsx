"use client";

import { useEffect, useState } from "react";

export function ConfirmationCountdown({ expiresAt }: { expiresAt: string }) {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const target = new Date(expiresAt).getTime();

    function tick(): void {
      setRemaining(target - Date.now());
    }

    tick();
    const interval = setInterval(tick, 30_000);

    return () => clearInterval(interval);
  }, [expiresAt]);

  if (remaining === null) {
    return <span>Calculando…</span>;
  }

  if (remaining <= 0) {
    return <span className="font-semibold text-danger">Expirado</span>;
  }

  const totalMinutes = Math.max(1, Math.ceil(remaining / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return (
    <span>
      {hours > 0 ? `${hours}h ` : ""}
      {String(minutes).padStart(2, "0")}min
    </span>
  );
}
