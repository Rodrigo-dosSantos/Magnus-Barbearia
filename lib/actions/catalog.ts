"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { fail, type ActionResult } from "@/lib/action-result";
import {
  createBarberAsActor,
  resetBarberPasswordAsActor,
  setBarberActiveAsActor,
  setServiceActiveAsActor,
  updateBarberAsActor,
  upsertServiceAsActor,
} from "@/lib/catalog/service";
import { requireOwner } from "@/lib/authz";
import { idSchema } from "@/lib/validation/id";
import type {
  BarberCreateInput,
  BarberUpdateInput,
  ServiceInput,
} from "@/lib/validation/catalog";

function revalidateCatalog(): void {
  revalidatePath("/admin/servicos");
  revalidatePath("/admin/barbeiros");
  revalidatePath("/admin/clientes");
  revalidatePath("/admin/agenda");
  revalidatePath("/agendar");
  revalidatePath("/");
}

export async function saveService(
  input: ServiceInput,
): Promise<ActionResult<{ id: string }>> {
  const actor = await requireOwner();
  const result = await upsertServiceAsActor(actor, input);

  if (result.ok) {
    revalidateCatalog();
  }

  return result;
}

export async function toggleService(
  formData: FormData,
): Promise<ActionResult<{ id: string; active: boolean }>> {
  const parsed = idSchema.safeParse(String(formData.get("id") ?? ""));

  if (!parsed.success) {
    return fail("VALIDATION", "Serviço inválido");
  }

  const active = String(formData.get("active") ?? "") === "true";
  const actor = await requireOwner();
  const result = await setServiceActiveAsActor(actor, parsed.data, active);

  if (result.ok) {
    revalidateCatalog();
  }

  return result;
}

export async function saveBarber(
  input: BarberCreateInput,
): Promise<ActionResult<{ barberId: string; userId: string }>> {
  const actor = await requireOwner();
  const result = await createBarberAsActor(actor, input);

  if (result.ok) {
    revalidateCatalog();
  }

  return result;
}

export async function updateBarber(
  input: BarberUpdateInput,
): Promise<ActionResult<{ id: string }>> {
  const actor = await requireOwner();
  const result = await updateBarberAsActor(actor, input);

  if (result.ok) {
    revalidateCatalog();
  }

  return result;
}

export async function toggleBarber(
  formData: FormData,
): Promise<ActionResult<{ id: string; active: boolean }>> {
  const parsed = idSchema.safeParse(String(formData.get("id") ?? ""));

  if (!parsed.success) {
    return fail("VALIDATION", "Barbeiro inválido");
  }

  const active = String(formData.get("active") ?? "") === "true";
  const actor = await requireOwner();
  const result = await setBarberActiveAsActor(actor, parsed.data, active);

  if (result.ok) {
    revalidateCatalog();
  }

  return result;
}

export async function resetBarberPassword(
  barberId: string,
): Promise<ActionResult<{ tempPassword: string }>> {
  if (!idSchema.safeParse(barberId).success) {
    return fail("VALIDATION", "Barbeiro inválido");
  }

  const actor = await requireOwner();
  const tempPassword = randomBytes(9).toString("base64url");
  const result = await resetBarberPasswordAsActor(
    actor,
    barberId,
    tempPassword,
  );

  if (!result.ok) {
    return result;
  }

  revalidateCatalog();
  return { ok: true, data: { tempPassword } };
}
