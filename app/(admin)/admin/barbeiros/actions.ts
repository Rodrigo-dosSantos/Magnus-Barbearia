"use server";

import { randomBytes } from "node:crypto";
import {
  resetBarberPassword,
  saveBarber,
  toggleBarber,
  updateBarber,
} from "@/lib/actions/catalog";

export type BarberFormState = {
  error?: string;
  success?: string;
  tempPassword?: string;
  email?: string;
};

export async function barberCreateFormAction(
  _previous: BarberFormState,
  formData: FormData,
): Promise<BarberFormState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const tempPassword = randomBytes(9).toString("base64url");

  const result = await saveBarber({
    name: String(formData.get("name") ?? ""),
    whatsapp: String(formData.get("whatsapp") ?? ""),
    email,
    tempPassword,
    bio: String(formData.get("bio") ?? ""),
    photoUrl: String(formData.get("photoUrl") ?? ""),
  });

  if (!result.ok) {
    return { error: result.message };
  }

  return {
    success: `Login criado para ${email}.`,
    tempPassword,
    email,
  };
}

export async function barberUpdateFormAction(
  _previous: BarberFormState,
  formData: FormData,
): Promise<BarberFormState> {
  const result = await updateBarber({
    id: String(formData.get("id") ?? ""),
    name: String(formData.get("name") ?? ""),
    whatsapp: String(formData.get("whatsapp") ?? ""),
    bio: String(formData.get("bio") ?? ""),
    photoUrl: String(formData.get("photoUrl") ?? ""),
  });

  if (!result.ok) {
    return { error: result.message };
  }

  return { success: "Barbeiro atualizado." };
}

export async function resetPasswordFormAction(
  _previous: BarberFormState,
  formData: FormData,
): Promise<BarberFormState> {
  const barberId = String(formData.get("barberId") ?? "");
  const email = String(formData.get("email") ?? "");
  const result = await resetBarberPassword(barberId);

  if (!result.ok) {
    return { error: result.message };
  }

  return {
    success: "Senha temporária gerada. Repasse ao barbeiro.",
    tempPassword: result.data.tempPassword,
    email,
  };
}

export async function toggleBarberFormAction(
  formData: FormData,
): Promise<void> {
  await toggleBarber(formData);
}
