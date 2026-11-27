"use server";

import {
  cancelSubscription,
  createSubscription,
  renewSubscription,
} from "@/lib/actions/plans";

export type SubscriptionFormState = {
  error?: string;
  success?: string;
};

export async function subscriptionFormAction(
  _previous: SubscriptionFormState,
  formData: FormData,
): Promise<SubscriptionFormState> {
  const result = await createSubscription({
    clientId: String(formData.get("clientId") ?? ""),
    planId: String(formData.get("planId") ?? ""),
    startDate: String(formData.get("startDate") ?? ""),
  });

  if (!result.ok) {
    return { error: result.message };
  }

  return { success: "Assinatura ativada." };
}

export async function renewSubscriptionFormAction(
  formData: FormData,
): Promise<void> {
  await renewSubscription(formData);
}

export async function cancelSubscriptionFormAction(
  formData: FormData,
): Promise<void> {
  await cancelSubscription(formData);
}
