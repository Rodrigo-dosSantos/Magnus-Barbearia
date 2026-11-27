import { eq } from "drizzle-orm";
import { appointments, subscriptions } from "@/db/schema";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import type { Transaction } from "@/lib/booking/expire";

export async function consumeQuota(
  tx: Transaction,
  appointmentId: string,
  now: Date,
): Promise<ActionResult<{ used: number; total: number }>> {
  const [appointment] = await tx
    .select()
    .from(appointments)
    .where(eq(appointments.id, appointmentId))
    .for("update")
    .limit(1);

  if (!appointment) {
    return fail("NOT_FOUND", "Agendamento não encontrado");
  }

  if (!appointment.coveredByPlan || !appointment.subscriptionId) {
    return fail("NOT_COVERED", "Este agendamento não usa o plano");
  }

  const [subscription] = await tx
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.id, appointment.subscriptionId))
    .for("update")
    .limit(1);

  if (!subscription) {
    return fail("NOT_COVERED", "Assinatura não encontrada");
  }

  if (appointment.planConsumedAt) {
    return ok({
      used: subscription.usedCount,
      total: subscription.quotaTotal,
    });
  }

  if (
    subscription.usedCount + appointment.planUsageCost >
    subscription.quotaTotal
  ) {
    return fail(
      "QUOTA_EXHAUSTED",
      "A cota do plano acabou. Confirme como avulso ou renove o plano.",
    );
  }

  const [updated] = await tx
    .update(subscriptions)
    .set({ usedCount: subscription.usedCount + appointment.planUsageCost })
    .where(eq(subscriptions.id, subscription.id))
    .returning({
      used: subscriptions.usedCount,
      total: subscriptions.quotaTotal,
    });

  await tx
    .update(appointments)
    .set({ planConsumedAt: now })
    .where(eq(appointments.id, appointment.id));

  return ok({ used: updated.used, total: updated.total });
}

export async function refundQuota(
  tx: Transaction,
  appointmentId: string,
): Promise<void> {
  const [appointment] = await tx
    .select()
    .from(appointments)
    .where(eq(appointments.id, appointmentId))
    .for("update")
    .limit(1);

  if (
    !appointment ||
    !appointment.planConsumedAt ||
    !appointment.subscriptionId
  ) {
    return;
  }

  const [subscription] = await tx
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.id, appointment.subscriptionId))
    .for("update")
    .limit(1);

  if (!subscription) {
    return;
  }

  await tx
    .update(subscriptions)
    .set({
      usedCount: Math.max(
        0,
        subscription.usedCount - appointment.planUsageCost,
      ),
    })
    .where(eq(subscriptions.id, subscription.id));

  await tx
    .update(appointments)
    .set({ planConsumedAt: null })
    .where(eq(appointments.id, appointment.id));
}
