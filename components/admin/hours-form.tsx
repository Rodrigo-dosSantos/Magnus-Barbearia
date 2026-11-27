"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { BusinessHour } from "@/lib/settings";
import { saveHoursAction, type FormState } from "@/app/(admin)/admin/config/actions";

const weekdays = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];

type WindowRow = {
  weekday: number;
  opensAt: string;
  closesAt: string;
};

const initialState: FormState = {};

function toRows(hours: BusinessHour[]): WindowRow[] {
  if (hours.length === 0) {
    return [{ weekday: 2, opensAt: "09:00", closesAt: "19:00" }];
  }

  return hours.map((hour) => ({
    weekday: hour.weekday,
    opensAt: hour.opensAt.slice(0, 5),
    closesAt: hour.closesAt.slice(0, 5),
  }));
}

export function HoursForm({ hours }: { hours: BusinessHour[] }) {
  const [rows, setRows] = useState<WindowRow[]>(() => toRows(hours));
  const [state, formAction, pending] = useActionState(
    saveHoursAction,
    initialState,
  );

  function updateRow(index: number, patch: Partial<WindowRow>): void {
    setRows((current) =>
      current.map((row, position) =>
        position === index ? { ...row, ...patch } : row,
      ),
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="windows" value={JSON.stringify(rows)} />

      <div className="space-y-3">
        {rows.map((row, index) => (
          <div
            key={`${index}-${row.weekday}`}
            className="grid gap-2 rounded-xl border border-navy-900/10 bg-white p-3 sm:grid-cols-[1.2fr_1fr_1fr_auto] sm:items-end"
          >
            <div className="space-y-1">
              <label
                htmlFor={`weekday-${index}`}
                className="text-xs font-medium text-navy-900/60"
              >
                Dia
              </label>
              <select
                id={`weekday-${index}`}
                value={row.weekday}
                onChange={(event) =>
                  updateRow(index, { weekday: Number(event.target.value) })
                }
                className="h-12 w-full rounded-xl border border-navy-900/15 bg-white px-3 text-base focus-visible:border-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40"
              >
                {weekdays.map((label, value) => (
                  <option key={label} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor={`opens-${index}`}
                className="text-xs font-medium text-navy-900/60"
              >
                Abre
              </label>
              <Input
                id={`opens-${index}`}
                type="time"
                value={row.opensAt}
                onChange={(event) =>
                  updateRow(index, { opensAt: event.target.value })
                }
                required
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor={`closes-${index}`}
                className="text-xs font-medium text-navy-900/60"
              >
                Fecha
              </label>
              <Input
                id={`closes-${index}`}
                type="time"
                value={row.closesAt}
                onChange={(event) =>
                  updateRow(index, { closesAt: event.target.value })
                }
                required
              />
            </div>

            <Button
              variant="ghost"
              onClick={() =>
                setRows((current) =>
                  current.filter((_, position) => position !== index),
                )
              }
              aria-label={`Remover janela de ${weekdays[row.weekday]}`}
              className="text-danger"
            >
              Remover
            </Button>
          </div>
        ))}
      </div>

      <Button
        variant="ghost"
        onClick={() =>
          setRows((current) => [
            ...current,
            { weekday: 2, opensAt: "09:00", closesAt: "19:00" },
          ])
        }
      >
        Adicionar janela
      </Button>

      {state.error ? (
        <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p role="status" className="rounded-lg bg-green-500/15 px-3 py-2 text-sm text-green-600">
          {state.success}
        </p>
      ) : null}

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando…" : "Salvar funcionamento"}
        </Button>
      </div>
    </form>
  );
}
