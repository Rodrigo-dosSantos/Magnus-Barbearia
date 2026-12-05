"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  barberCreateFormAction,
  barberUpdateFormAction,
  type BarberFormState,
} from "@/app/(admin)/admin/barbeiros/actions";
import { CopyButton } from "./copy-button";

export type BarberFormValue = {
  id: string;
  name: string;
  whatsappE164: string;
  bio: string | null;
  photoUrl: string | null;
  email: string | null;
};

const initialState: BarberFormState = {};

export function BarberForm({ barber }: { barber?: BarberFormValue }) {
  const action = barber ? barberUpdateFormAction : barberCreateFormAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const prefix = barber?.id ?? "new";

  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-2">
      {barber ? <input type="hidden" name="id" value={barber.id} /> : null}

      <div className="space-y-1">
        <label htmlFor={`barber-name-${prefix}`} className="text-xs font-medium text-parchment-400">
          Nome
        </label>
        <Input
          id={`barber-name-${prefix}`}
          name="name"
          defaultValue={barber?.name}
          required
          minLength={2}
        />
      </div>

      <div className="space-y-1">
        <label htmlFor={`barber-whatsapp-${prefix}`} className="text-xs font-medium text-parchment-400">
          WhatsApp
        </label>
        <Input
          id={`barber-whatsapp-${prefix}`}
          name="whatsapp"
          type="tel"
          inputMode="tel"
          defaultValue={barber?.whatsappE164}
          placeholder="(54) 99999-9999"
          required
        />
      </div>

      {barber ? (
        <div className="space-y-1 sm:col-span-2">
          <p className="text-xs font-medium text-parchment-400">Login</p>
          <p className="rounded-xl bg-ink-950 px-4 py-3 text-sm text-parchment-400">
            {barber.email ?? "Sem login cadastrado"}
          </p>
        </div>
      ) : (
        <div className="space-y-1 sm:col-span-2">
          <label htmlFor="barber-email" className="text-xs font-medium text-parchment-400">
            E-mail de acesso
          </label>
          <Input
            id="barber-email"
            name="email"
            type="email"
            autoComplete="off"
            required
          />
          <p className="text-xs text-parchment-400">
            A senha temporária é gerada pelo sistema e aparece uma única vez.
          </p>
        </div>
      )}

      <div className="space-y-1 sm:col-span-2">
        <label htmlFor={`barber-bio-${prefix}`} className="text-xs font-medium text-parchment-400">
          Bio (opcional)
        </label>
        <Input
          id={`barber-bio-${prefix}`}
          name="bio"
          defaultValue={barber?.bio ?? ""}
          maxLength={500}
        />
      </div>

      <div className="space-y-1 sm:col-span-2">
        <label htmlFor={`barber-photo-${prefix}`} className="text-xs font-medium text-parchment-400">
          Foto por URL (opcional)
        </label>
        <Input
          id={`barber-photo-${prefix}`}
          name="photoUrl"
          type="url"
          defaultValue={barber?.photoUrl ?? ""}
          placeholder="https://…"
        />
      </div>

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

      {state.tempPassword ? (
        <div className="rounded-xl border border-gold/60 bg-gold/10 p-4 sm:col-span-2">
          <p className="text-sm font-semibold text-parchment-100">
            Senha temporária de {state.email}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <code className="rounded-lg bg-ink-900 px-3 py-2 text-sm text-parchment-100">
              {state.tempPassword}
            </code>
            <CopyButton value={state.tempPassword} />
          </div>
          <p className="mt-2 text-xs text-parchment-400">
            Ela não será exibida novamente. O barbeiro troca no primeiro acesso.
          </p>
        </div>
      ) : null}

      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending
            ? "Salvando…"
            : barber
              ? "Salvar alterações"
              : "Cadastrar barbeiro"}
        </Button>
      </div>
    </form>
  );
}
