"use server";

import { savePlan, togglePlan } from "@/lib/actions/plans";

export type PlanFormState = {
  error?: string;
  success?: string;
};

export async function planFormAction(
  _previous: PlanFormState,
  formData: FormData,
): Promise<PlanFormState> {
  const id = String(formData.get("id") ?? "") || undefined;
  const price = Number(
    String(formData.get("price") ?? "0").replace(",", "."),
  );

  const result = await savePlan({
    id,
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    priceCents: Number.isFinite(price) ? Math.round(price * 100) : -1,
    quota: Number(formData.get("quota") ?? 4),
    cycleDays: Number(formData.get("cycleDays") ?? 30),
    serviceIds: formData
      .getAll("serviceIds")
      .map((value) => String(value))
      .filter(Boolean),
  });

  if (!result.ok) {
    return { error: result.message };
  }

  return { success: id ? "Plano atualizado." : "Plano criado." };
}

export async function togglePlanFormAction(
  formData: FormData,
): Promise<void> {
  await togglePlan(formData);
}
