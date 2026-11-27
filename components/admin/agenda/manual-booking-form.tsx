"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AgendaOptions } from "@/lib/queries/agenda";
import { manualFormAction, type AgendaFormState } from "@/app/(admin)/admin/agenda/actions";

const initialState: AgendaFormState = {};

const selectClass =
  "h-12 w-full rounded-xl border border-navy-900/15 bg-white px-3 text-base focus-visible:border-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40";

export function ManualBookingForm({
  options,
  defaultDate,
  lockedBarberId,
}: {
  options: AgendaOptions;
  defaultDate: string;
  lockedBarberId?: string | null;
}) {
  const [state, formAction, pending] = useActionState(
    manualFormAction,
    initialState,
  );

  const barbers = lockedBarberId
    ? options.barbers.filter((barber) => barber.id === lockedBarberId)
    : options.barbers;

  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1">
        <label htmlFor="manual-barber" className="text-xs font-medium text-navy-900/60">
          Barbeiro
        </label>
        <select
          id="manual-barber"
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
        <label htmlFor="manual-service" className="text-xs font-medium text-navy-900/60">
          Serviço
        </label>
        <select
          id="manual-service"
          name="serviceId"
          required
          className={selectClass}
        >
          {options.services.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name} · {service.durationMin} min
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label htmlFor="manual-date" className="text-xs font-medium text-navy-900/60">
          Data
        </label>
        <Input id="manual-date" name="date" type="date" defaultValue={defaultDate} required />
      </div>

      <div className="space-y-1">
        <label htmlFor="manual-time" className="text-xs font-medium text-navy-900/60">
          Horário
        </label>
        <Input id="manual-time" name="time" type="time" defaultValue="09:00" required />
      </div>

      <div className="space-y-1">
        <label htmlFor="manual-name" className="text-xs font-medium text-navy-900/60">
          Cliente
        </label>
        <Input id="manual-name" name="clientName" autoComplete="off" required minLength={2} />
      </div>

      <div className="space-y-1">
        <label htmlFor="manual-phone" className="text-xs font-medium text-navy-900/60">
          WhatsApp
        </label>
        <Input
          id="manual-phone"
          name="clientPhone"
          type="tel"
          inputMode="tel"
          placeholder="(54) 99999-9999"
          required
        />
      </div>

      <div className="space-y-1 sm:col-span-2">
        <label htmlFor="manual-notes" className="text-xs font-medium text-navy-900/60">
          Observação (opcional)
        </label>
        <Input id="manual-notes" name="notes" maxLength={500} />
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
        <Button type="submit" disabled={pending}>
          {pending ? "Criando…" : "Criar agendamento"}
        </Button>
      </div>
    </form>
  );
}
