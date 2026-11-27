"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { requireOwner } from "@/lib/authz";
import {
  cancelSubscriptionAsActor,
  createSubscriptionAsActor,
  renewSubscriptionAsActor,
  setPlanActiveAsActor,
  upsertPlanAsActor,
} from "@/lib/plans/service";
import type { PlanInput, SubscriptionInput } from "@/lib/validation/plan";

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

export async function togglePlan(formData: FormData): Promise<void> {
  const actor = await requireOwner();
  const id = String(formData.get("id") ?? "");
  const active = String(formData.get("active") ?? "") === "true";
  const result = await setPlanActiveAsActor(actor, id, active);

  if (!result.ok) {
    throw new Error(result.message);
  }

  revalidatePlans();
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

export async function renewSubscription(formData: FormData): Promise<void> {
  const actor = await requireOwner();
  const id = String(formData.get("id") ?? "");
  const result = await renewSubscriptionAsActor(actor, id);

  if (!result.ok) {
    throw new Error(result.message);
  }

  revalidatePlans();
}

export async function cancelSubscription(formData: FormData): Promise<void> {
  const actor = await requireOwner();
  const id = String(formData.get("id") ?? "");
  const result = await cancelSubscriptionAsActor(actor, id);

  if (!result.ok) {
    throw new Error(result.message);
  }

  revalidatePlans();
}
