"use server";

import { saveService, toggleService } from "@/lib/actions/catalog";

export type CatalogFormState = {
  error?: string;
  success?: string;
};

export async function serviceFormAction(
  _previous: CatalogFormState,
  formData: FormData,
): Promise<CatalogFormState> {
  const id = String(formData.get("id") ?? "") || undefined;
  const price = Number(
    String(formData.get("price") ?? "0").replace(",", "."),
  );

  const result = await saveService({
    id,
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    priceCents: Number.isFinite(price) ? Math.round(price * 100) : -1,
    durationMin: Number(formData.get("durationMin") ?? 0),
    kind:
      formData.get("kind") === "COMBO" ? "COMBO" : "INDIVIDUAL",
    planUsageCost: Number(formData.get("planUsageCost") ?? 1),
    displayOrder: Number(formData.get("displayOrder") ?? 0),
  });

  if (!result.ok) {
    return { error: result.message };
  }

  return { success: id ? "Serviço atualizado." : "Serviço criado." };
}

export async function toggleServiceFormAction(
  formData: FormData,
): Promise<void> {
  await toggleService(formData);
}
