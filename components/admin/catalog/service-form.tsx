"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { serviceFormAction, type CatalogFormState } from "@/app/(admin)/admin/servicos/actions";

export type ServiceFormValue = {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  durationMin: number;
  kind: "INDIVIDUAL" | "COMBO";
  planUsageCost: number;
  displayOrder: number;
};

const initialState: CatalogFormState = {};

const selectClass =
  "h-12 w-full rounded-xl border border-navy-900/15 bg-white px-3 text-base focus-visible:border-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40";

export function ServiceForm({ service }: { service?: ServiceFormValue }) {
  const [state, formAction, pending] = useActionState(
    serviceFormAction,
    initialState,
  );

  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-2">
      {service ? <input type="hidden" name="id" value={service.id} /> : null}

      <div className="space-y-1 sm:col-span-2">
        <label htmlFor={`service-name-${service?.id ?? "new"}`} className="text-xs font-medium text-navy-900/60">
          Nome
        </label>
        <Input
          id={`service-name-${service?.id ?? "new"}`}
          name="name"
          defaultValue={service?.name}
          required
          minLength={2}
        />
      </div>

      <div className="space-y-1 sm:col-span-2">
        <label htmlFor={`service-description-${service?.id ?? "new"}`} className="text-xs font-medium text-navy-900/60">
          Descrição (opcional)
        </label>
        <textarea
          id={`service-description-${service?.id ?? "new"}`}
          name="description"
          defaultValue={service?.description ?? ""}
          maxLength={500}
          rows={2}
          className="w-full rounded-xl border border-navy-900/15 bg-white px-4 py-3 text-base focus-visible:border-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40"
        />
      </div>

      <div className="space-y-1">
        <label htmlFor={`service-price-${service?.id ?? "new"}`} className="text-xs font-medium text-navy-900/60">
          Preço (R$)
        </label>
        <Input
          id={`service-price-${service?.id ?? "new"}`}
          name="price"
          type="number"
          min="0"
          step="0.01"
          defaultValue={service ? (service.priceCents / 100).toFixed(2) : "45.00"}
          required
        />
      </div>

      <div className="space-y-1">
        <label htmlFor={`service-duration-${service?.id ?? "new"}`} className="text-xs font-medium text-navy-900/60">
          Duração (min)
        </label>
        <Input
          id={`service-duration-${service?.id ?? "new"}`}
          name="durationMin"
          type="number"
          min="5"
          max="240"
          step="5"
          defaultValue={service?.durationMin ?? 30}
          required
        />
      </div>

      <div className="space-y-1">
        <label htmlFor={`service-kind-${service?.id ?? "new"}`} className="text-xs font-medium text-navy-900/60">
          Tipo
        </label>
        <select
          id={`service-kind-${service?.id ?? "new"}`}
          name="kind"
          defaultValue={service?.kind ?? "INDIVIDUAL"}
          className={selectClass}
        >
          <option value="INDIVIDUAL">Individual</option>
          <option value="COMBO">Combo</option>
        </select>
      </div>

      <div className="space-y-1">
        <label htmlFor={`service-usage-${service?.id ?? "new"}`} className="text-xs font-medium text-navy-900/60">
          Usos do plano
        </label>
        <Input
          id={`service-usage-${service?.id ?? "new"}`}
          name="planUsageCost"
          type="number"
          min="1"
          max="5"
          defaultValue={service?.planUsageCost ?? 1}
          required
        />
      </div>

      <div className="space-y-1">
        <label htmlFor={`service-order-${service?.id ?? "new"}`} className="text-xs font-medium text-navy-900/60">
          Ordem
        </label>
        <Input
          id={`service-order-${service?.id ?? "new"}`}
          name="displayOrder"
          type="number"
          min="0"
          max="999"
          defaultValue={service?.displayOrder ?? 0}
        />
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
          {pending ? "Salvando…" : service ? "Salvar alterações" : "Criar serviço"}
        </Button>
      </div>
    </form>
  );
}
