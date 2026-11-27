"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { requireOwner } from "@/lib/authz";
import {
  replaceBusinessHours as persistHours,
  updateSettings as persistSettings,
  type BusinessHour,
  type Settings,
} from "@/lib/settings";
import {
  settingsInputSchema,
  windowsSchema,
} from "@/lib/validation/settings";

function revalidatePublicSurfaces(): void {
  revalidatePath("/admin/config");
  revalidatePath("/");
  revalidatePath("/agendar");
}

export async function updateSettings(
  input: unknown,
): Promise<ActionResult<Settings>> {
  await requireOwner();

  const parsed = settingsInputSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION",
      message: parsed.error.issues[0]?.message ?? "Dados inválidos",
    };
  }

  const result = await persistSettings(parsed.data);

  if (result.ok) {
    revalidatePublicSurfaces();
  }

  return result;
}

export async function replaceBusinessHours(
  input: unknown,
): Promise<ActionResult<BusinessHour[]>> {
  await requireOwner();

  const parsed = windowsSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION",
      message: parsed.error.issues[0]?.message ?? "Funcionamento inválido",
    };
  }

  const result = await persistHours(parsed.data);

  if (result.ok) {
    revalidatePublicSurfaces();
  }

  return result;
}
