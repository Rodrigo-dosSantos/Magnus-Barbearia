"use server";

import {
  replaceBusinessHours,
  updateSettings,
} from "@/lib/actions/settings";

export type FormState = {
  error?: string;
  success?: string;
};

export async function saveSettingsAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const input = Object.fromEntries(formData.entries());
  const result = await updateSettings(input);

  if (!result.ok) {
    return { error: result.message };
  }

  return { success: "Configurações salvas." };
}

export async function saveHoursAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const raw = String(formData.get("windows") ?? "[]");
  let windows: unknown;

  try {
    windows = JSON.parse(raw);
  } catch {
    return { error: "Não foi possível ler os horários enviados." };
  }

  const result = await replaceBusinessHours(windows);

  if (!result.ok) {
    return { error: result.message };
  }

  return { success: "Funcionamento salvo." };
}
