"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import {
  resetPasswordFormAction,
  type BarberFormState,
} from "@/app/(admin)/admin/barbeiros/actions";
import { CopyButton } from "./copy-button";

const initialState: BarberFormState = {};

export function ResetPasswordForm({
  barberId,
  email,
}: {
  barberId: string;
  email: string | null;
}) {
  const [state, formAction, pending] = useActionState(
    resetPasswordFormAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="barberId" value={barberId} />
      <input type="hidden" name="email" value={email ?? ""} />
      <Button type="submit" variant="ghost" size="sm" disabled={pending}>
        {pending ? "Gerando…" : "Redefinir senha"}
      </Button>

      {state.error ? (
        <p role="alert" className="text-xs text-danger">
          {state.error}
        </p>
      ) : null}

      {state.tempPassword ? (
        <div className="rounded-xl border border-gold/60 bg-gold/10 p-3">
          <p className="text-xs font-semibold text-parchment-100">
            Nova senha temporária
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="rounded-lg bg-ink-900 px-2 py-1 text-xs text-parchment-100">
              {state.tempPassword}
            </code>
            <CopyButton value={state.tempPassword} />
          </div>
          <p className="mt-2 text-xs text-parchment-400">
            Aparece uma única vez.
          </p>
        </div>
      ) : null}
    </form>
  );
}
