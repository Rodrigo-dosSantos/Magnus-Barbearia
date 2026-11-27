"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  subscriptionFormAction,
  type SubscriptionFormState,
} from "@/app/(admin)/admin/clientes/[id]/actions";

const initialState: SubscriptionFormState = {};

export function SubscriptionForm({
  clientId,
  plans,
  defaultDate,
}: {
  clientId: string;
  plans: { id: string; name: string; quota: number; cycleDays: number }[];
  defaultDate: string;
}) {
  const [state, formAction, pending] = useActionState(
    subscriptionFormAction,
    initialState,
  );

  if (plans.length === 0) {
    return (
      <p className="text-sm text-navy-900/50">
        Nenhum plano ativo cadastrado. Crie um plano na área Planos.
      </p>
    );
  }

  return (
    <form action={formAction} className="mt-3 grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="clientId" value={clientId} />

      <div className="space-y-1">
        <label htmlFor="subscription-plan" className="text-xs font-medium text-navy-900/60">
          Plano
        </label>
        <select
          id="subscription-plan"
          name="planId"
          required
          className="h-12 w-full rounded-xl border border-navy-900/15 bg-white px-3 text-base focus-visible:border-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40"
        >
          {plans.map((plan) => (
            <option key={plan.id} value={plan.id}>
              {plan.name} · {plan.quota} usos / {plan.cycleDays} dias
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label htmlFor="subscription-start" className="text-xs font-medium text-navy-900/60">
          Início
        </label>
        <Input
          id="subscription-start"
          name="startDate"
          type="date"
          defaultValue={defaultDate}
          required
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
          {pending ? "Ativando…" : "Ativar assinatura"}
        </Button>
      </div>
    </form>
  );
}
