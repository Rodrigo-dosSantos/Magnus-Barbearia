"use server";

import { revalidatePath } from "next/cache";
import { fail, type ActionResult } from "@/lib/action-result";
import { requireOwner } from "@/lib/authz";
import {
  cancelSubscriptionAsActor,
  createSubscriptionAsActor,
  renewSubscriptionAsActor,
  setPlanActiveAsActor,
  upsertPlanAsActor,
} from "@/lib/plans/service";
import type { PlanInput, SubscriptionInput } from "@/lib/validation/plan";
import { idSchema } from "@/lib/validation/id";

function revalidatePlans(): void {
  revalidatePath("/admin/planos");
  revalidatePath("/admin/clientes");
  revalidatePath("/admin/agenda");
  revalidatePath("/agendar");
  revalidatePath("/");
}

export async function savePlan(
  input: PlanInput,
): Promise<ActionResult<{ id: string }>> {
  const actor = await requireOwner();
  const result = await upsertPlanAsActor(actor, input);

  if (result.ok) {
    revalidatePlans();
  }

  return result;
}

export async function togglePlan(
  formData: FormData,
): Promise<ActionResult<{ id: string; active: boolean }>> {
  const parsed = idSchema.safeParse(String(formData.get("id") ?? ""));

  if (!parsed.success) {
    return fail("VALIDATION", "Plano inválido");
  }

  const active = String(formData.get("active") ?? "") === "true";
  const actor = await requireOwner();
  const result = await setPlanActiveAsActor(actor, parsed.data, active);

  if (result.ok) {
    revalidatePlans();
  }

  return result;
}

export async function createSubscription(
  input: SubscriptionInput,
): Promise<ActionResult<{ id: string }>> {
  const actor = await requireOwner();
  const result = await createSubscriptionAsActor(actor, input);

  if (result.ok) {
    revalidatePlans();
  }

  return result;
}

export async function renewSubscription(
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const parsed = idSchema.safeParse(String(formData.get("id") ?? ""));

  if (!parsed.success) {
    return fail("VALIDATION", "Assinatura inválida");
  }

  const actor = await requireOwner();
  const result = await renewSubscriptionAsActor(actor, parsed.data);

  if (result.ok) {
    revalidatePlans();
  }

  return result;
}

export async function cancelSubscription(
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const parsed = idSchema.safeParse(String(formData.get("id") ?? ""));

  if (!parsed.success) {
    return fail("VALIDATION", "Assinatura inválida");
  }

  const actor = await requireOwner();
  const result = await cancelSubscriptionAsActor(actor, parsed.data);

  if (result.ok) {
    revalidatePlans();
  }

  return result;
}
