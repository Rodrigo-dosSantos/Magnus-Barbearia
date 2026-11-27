"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AgendaOptions } from "@/lib/queries/agenda";
import { blockFormAction, type AgendaFormState } from "@/app/(admin)/admin/agenda/actions";

const initialState: AgendaFormState = {};

const selectClass =
  "h-12 w-full rounded-xl border border-navy-900/15 bg-white px-3 text-base focus-visible:border-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40";

export function BlockForm({
  options,
  defaultDate,
  lockedBarberId,
}: {
  options: AgendaOptions;
  defaultDate: string;
  lockedBarberId?: string | null;
}) {
  const [state, formAction, pending] = useActionState(
    blockFormAction,
    initialState,
  );

  const barbers = lockedBarberId
    ? options.barbers.filter((barber) => barber.id === lockedBarberId)
    : options.barbers;

  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1">
        <label htmlFor="block-barber" className="text-xs font-medium text-navy-900/60">
          Barbeiro
        </label>
        <select
          id="block-barber"
          name="barberId"
          required
          defaultValue={lockedBarberId ?? barbers[0]?.id}
          className={selectClass}
        >
          {barbers.map((barber) => (
            <option key={barber.id} value={barber.id}>
              {barber.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label htmlFor="block-date" className="text-xs font-medium text-navy-900/60">
          Data
        </label>
        <Input id="block-date" name="date" type="date" defaultValue={defaultDate} required />
      </div>

      <div className="space-y-1">
        <label htmlFor="block-start" className="text-xs font-medium text-navy-900/60">
          Início
        </label>
        <Input id="block-start" name="startsAt" type="time" defaultValue="12:00" required />
      </div>

      <div className="space-y-1">
        <label htmlFor="block-end" className="text-xs font-medium text-navy-900/60">
          Fim
        </label>
        <Input id="block-end" name="endsAt" type="time" defaultValue="13:00" required />
      </div>

      <div className="space-y-1 sm:col-span-2">
        <label htmlFor="block-reason" className="text-xs font-medium text-navy-900/60">
          Motivo
        </label>
        <Input id="block-reason" name="reason" placeholder="Almoço, folga, médico…" required minLength={2} />
      </div>

      {state.error ? (
        <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger sm:col-span-2">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p role="status" className="rounded-lg bg-green-500/15 px-3 py-2 text-sm text-green-600 sm:col-span-2">
          {state.success}
        </p>
      ) : null}

      <div className="sm:col-span-2">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Bloqueando…" : "Bloquear horário"}
        </Button>
      </div>
    </form>
  );
}
