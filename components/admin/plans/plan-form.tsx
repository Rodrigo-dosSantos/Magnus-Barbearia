"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { planFormAction, type PlanFormState } from "@/app/(admin)/admin/planos/actions";

export type PlanFormValue = {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  quota: number;
  cycleDays: number;
  serviceIds: string[];
};

const initialState: PlanFormState = {};

export function PlanForm({
  plan,
  services,
}: {
  plan?: PlanFormValue;
  services: { id: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState(
    planFormAction,
    initialState,
  );
  const prefix = plan?.id ?? "new";

  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-2">
      {plan ? <input type="hidden" name="id" value={plan.id} /> : null}

      <div className="space-y-1 sm:col-span-2">
        <label htmlFor={`plan-name-${prefix}`} className="text-xs font-medium text-parchment-400">
          Nome do plano
        </label>
        <Input
          id={`plan-name-${prefix}`}
          name="name"
          defaultValue={plan?.name ?? "Mensal"}
          required
          minLength={2}
        />
      </div>

      <div className="space-y-1 sm:col-span-2">
        <label htmlFor={`plan-description-${prefix}`} className="text-xs font-medium text-parchment-400">
          Descrição (opcional)
        </label>
        <Input
          id={`plan-description-${prefix}`}
          name="description"
          defaultValue={plan?.description ?? ""}
          maxLength={500}
        />
      </div>

      <div className="space-y-1">
        <label htmlFor={`plan-price-${prefix}`} className="text-xs font-medium text-parchment-400">
          Preço mensal (R$)
        </label>
        <Input
          id={`plan-price-${prefix}`}
          name="price"
          type="number"
          min="0"
          step="0.01"
          defaultValue={plan ? (plan.priceCents / 100).toFixed(2) : "150.00"}
          required
        />
      </div>

      <div className="space-y-1">
        <label htmlFor={`plan-quota-${prefix}`} className="text-xs font-medium text-parchment-400">
          Usos por ciclo
        </label>
        <Input
          id={`plan-quota-${prefix}`}
          name="quota"
          type="number"
          min="1"
          max="20"
          defaultValue={plan?.quota ?? 4}
          required
        />
      </div>

      <div className="space-y-1">
        <label htmlFor={`plan-cycle-${prefix}`} className="text-xs font-medium text-parchment-400">
          Duração do ciclo (dias)
        </label>
        <Input
          id={`plan-cycle-${prefix}`}
          name="cycleDays"
          type="number"
          min="1"
          max="365"
          defaultValue={plan?.cycleDays ?? 30}
          required
        />
      </div>

      <fieldset className="space-y-2 sm:col-span-2">
        <legend className="text-xs font-medium text-parchment-400">
          Serviços cobertos
        </legend>
        {services.length === 0 ? (
          <p className="text-sm text-parchment-400">
            Cadastre serviços antes de montar o plano.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {services.map((service) => (
              <label
                key={service.id}
                className="flex min-h-11 items-center gap-2 rounded-xl border border-bronze-700/70 bg-ink-950 px-3 py-2 text-sm text-parchment-100"
              >
                <input
                  type="checkbox"
                  name="serviceIds"
                  value={service.id}
                  defaultChecked={plan?.serviceIds.includes(service.id)}
                  className="size-4 accent-gold"
                />
                {service.name}
              </label>
            ))}
          </div>
        )}
      </fieldset>

      {state.error ? (
        <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger sm:col-span-2">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p role="status" className="rounded-lg bg-gold/20 px-3 py-2 text-sm text-gold sm:col-span-2">
          {state.success}
        </p>
      ) : null}

      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando…" : plan ? "Salvar alterações" : "Criar plano"}
        </Button>
      </div>
    </form>
  );
}
