"use client";

import { useState, useTransition } from "react";
import {
  cancelAppointment,
  completeAppointment,
  confirmAppointment,
  markNoShow,
} from "@/lib/actions/appointments";
import type { AppointmentStatus } from "@/db/schema";

const buttonClass =
  "rounded-lg px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:opacity-50";

export function AppointmentActions({
  id,
  status,
}: {
  id: string;
  status: AppointmentStatus;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(
    action: () => Promise<
      { ok: true } | { ok: false; code: string; message: string }
    >,
  ): void {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.message);
      }
    });
  }

  if (status !== "PENDING" && status !== "CONFIRMED") {
    return null;
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {status === "PENDING" ? (
          <>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => confirmAppointment(id))}
              className={`${buttonClass} bg-green-gradient text-navy-900`}
            >
              Confirmar
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => cancelAppointment(id))}
              className={`${buttonClass} bg-danger/10 text-danger`}
            >
              Recusar
            </button>
          </>
        ) : null}

        {status === "CONFIRMED" ? (
          <>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => completeAppointment(id))}
              className={`${buttonClass} bg-navy-900 text-gold-500`}
            >
              Concluir
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => markNoShow(id))}
              className={`${buttonClass} bg-gold-100 text-navy-900`}
            >
              Não veio
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => cancelAppointment(id))}
              className={`${buttonClass} bg-danger/10 text-danger`}
            >
              Cancelar
            </button>
          </>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
