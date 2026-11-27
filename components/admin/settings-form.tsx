"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Settings } from "@/lib/settings";
import { saveSettingsAction, type FormState } from "@/app/(admin)/admin/config/actions";

const initialState: FormState = {};

const fields = [
  {
    name: "horizonDays",
    label: "Horizonte de agendamento (dias)",
    type: "number",
    min: 1,
    max: 90,
  },
  {
    name: "minLeadMinutes",
    label: "Antecedência mínima (minutos)",
    type: "number",
    min: 0,
    max: 1440,
  },
  {
    name: "pendingExpiryHours",
    label: "Expiração do pendente (horas)",
    type: "number",
    min: 1,
    max: 168,
  },
] as const;

export function SettingsForm({ settings }: { settings: Settings }) {
  const [state, formAction, pending] = useActionState(
    saveSettingsAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="timezone" value={settings.timezone} />

      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.name} className="space-y-2">
            <label htmlFor={field.name} className="text-sm font-medium">
              {field.label}
            </label>
            <Input
              id={field.name}
              name={field.name}
              type={field.type}
              min={field.min}
              max={field.max}
              defaultValue={settings[field.name]}
              required
            />
          </div>
        ))}

        <div className="space-y-2">
          <label htmlFor="slotGridMinutes" className="text-sm font-medium">
            Grade de horários
          </label>
          <select
            id="slotGridMinutes"
            name="slotGridMinutes"
            defaultValue={settings.slotGridMinutes}
            className="h-12 w-full rounded-xl border border-navy-900/15 bg-white px-4 text-base focus-visible:border-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40"
          >
            <option value={15}>15 minutos</option>
            <option value={30}>30 minutos</option>
            <option value={60}>60 minutos</option>
          </select>
        </div>

        <div className="space-y-2">
          <label htmlFor="shopWhatsappE164" className="text-sm font-medium">
            WhatsApp da loja (com DDI)
          </label>
          <Input
            id="shopWhatsappE164"
            name="shopWhatsappE164"
            defaultValue={settings.shopWhatsappE164}
            placeholder="+5554991571521"
            required
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <label htmlFor="instagramUrl" className="text-sm font-medium">
            Instagram
          </label>
          <Input
            id="instagramUrl"
            name="instagramUrl"
            type="url"
            defaultValue={settings.instagramUrl}
            placeholder="https://www.instagram.com/..."
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <label htmlFor="addressLine" className="text-sm font-medium">
            Endereço
          </label>
          <Input
            id="addressLine"
            name="addressLine"
            defaultValue={settings.addressLine}
            required
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <label htmlFor="mapsUrl" className="text-sm font-medium">
            Link do mapa (opcional)
          </label>
          <Input
            id="mapsUrl"
            name="mapsUrl"
            type="url"
            defaultValue={settings.mapsUrl}
            placeholder="https://maps.google.com/..."
          />
        </div>
      </div>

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

      <Button type="submit" disabled={pending}>
        {pending ? "Salvando…" : "Salvar configurações"}
      </Button>
    </form>
  );
}
