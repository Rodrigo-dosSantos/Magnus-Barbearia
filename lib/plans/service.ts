import { addDays } from "date-fns";
import { fromZonedTime } from "date-fns-tz";
import { and, eq, gte, ne } from "drizzle-orm";
import { db } from "@/db";
import { planServices, plans, subscriptions } from "@/db/schema";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import {
  assertOwner,
  ForbiddenError,
  type SessionUser,
} from "@/lib/authz-guards";
import { getSettings } from "@/lib/settings";
import {
  planInputSchema,
  subscriptionInputSchema,
  type PlanInput,
  type SubscriptionInput,
} from "@/lib/validation/plan";

function forbidden(error: unknown): boolean {
  return error instanceof ForbiddenError;
}

function ownerGuard(actor: SessionUser, message: string) {
  try {
    assertOwner(actor);
    return null;
  } catch (error) {
    if (forbidden(error)) {
      return fail("FORBIDDEN", message);
    }

    throw error;
  }
}

export async function upsertPlanAsActor(
  actor: SessionUser,
  input: PlanInput,
): Promise<ActionResult<{ id: string }>> {
  const denied = ownerGuard(actor, "Apenas o dono pode gerenciar planos");

  if (denied) {
    return denied;
  }

  const parsed = planInputSchema.safeParse(input);

  if (!parsed.success) {
    return fail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Dados inválidos",
    );
  }

  const values = {
    name: parsed.data.name,
    description: parsed.data.description?.trim() || "",
    priceCents: parsed.data.priceCents,
    quota: parsed.data.quota,
    cycleDays: parsed.data.cycleDays,
  };

  const created = await db.transaction(async (tx) => {
    let planId = parsed.data.id;

    if (planId) {
      const [updated] = await tx
        .update(plans)
        .set(values)
        .where(eq(plans.id, planId))
        .returning({ id: plans.id });

      if (!updated) {
        return null;
      }
    } else {
      const [inserted] = await tx
        .insert(plans)
        .values({ ...values, active: true })
        .returning({ id: plans.id });
      planId = inserted.id;
    }

    await tx.delete(planServices).where(eq(planServices.planId, planId));

    if (parsed.data.serviceIds.length > 0) {
      await tx.insert(planServices).values(
        parsed.data.serviceIds.map((serviceId) => ({
          planId: planId as string,
          serviceId,
        })),
      );
    }

    return planId;
  });

  if (!created) {
    return fail("NOT_FOUND", "Plano não encontrado");
  }

  return ok({ id: created });
}

export async function setPlanActiveAsActor(
  actor: SessionUser,
  id: string,
  active: boolean,
): Promise<ActionResult<{ id: string; active: boolean }>> {
  const denied = ownerGuard(actor, "Apenas o dono pode gerenciar planos");

  if (denied) {
    return denied;
  }

  const [updated] = await db
    .update(plans)
    .set({ active })
    .where(eq(plans.id, id))
    .returning({ id: plans.id, active: plans.active });

  if (!updated) {
    return fail("NOT_FOUND", "Plano não encontrado");
  }

  return ok(updated);
}

export async function createSubscriptionAsActor(
  actor: SessionUser,
  input: SubscriptionInput,
): Promise<ActionResult<{ id: string }>> {
  const denied = ownerGuard(
    actor,
    "Apenas o dono pode gerenciar assinaturas",
  );

  if (denied) {
    return denied;
  }

  const parsed = subscriptionInputSchema.safeParse(input);

  if (!parsed.success) {
    return fail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Dados inválidos",
    );
  }

  const now = new Date();

  const [plan] = await db
    .select()
    .from(plans)
    .where(and(eq(plans.id, parsed.data.planId), eq(plans.active, true)))
    .limit(1);

  if (!plan) {
    return fail("PLAN_UNAVAILABLE", "Plano indisponível");
  }

  const [existing] = await db
    .select({ id: subscriptions.id })
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.clientId, parsed.data.clientId),
        eq(subscriptions.status, "ACTIVE"),
        gte(subscriptions.cycleEnd, now),
      ),
    )
    .limit(1);

  if (existing) {
    return fail(
      "ALREADY_ACTIVE",
      "Este cliente já tem uma assinatura ativa",
    );
  }

  const settings = await getSettings();
  const cycleStart = fromZonedTime(
    `${parsed.data.startDate}T00:00:00`,
    settings.timezone,
  );

  const [created] = await db
    .insert(subscriptions)
    .values({
      clientId: parsed.data.clientId,
      planId: parsed.data.planId,
      cycleStart,
      cycleEnd: addDays(cycleStart, plan.cycleDays),
      quotaTotal: plan.quota,
      usedCount: 0,
      status: "ACTIVE",
    })
    .returning({ id: subscriptions.id });

  return ok(created);
}

export async function renewSubscriptionAsActor(
  actor: SessionUser,
  id: string,
): Promise<ActionResult<{ id: string }>> {
  const denied = ownerGuard(
    actor,
    "Apenas o dono pode gerenciar assinaturas",
  );

  if (denied) {
    return denied;
  }

  const [subscription] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.id, id))
    .limit(1);

  if (!subscription) {
    return fail("NOT_FOUND", "Assinatura não encontrada");
  }

  if (subscription.status === "CANCELED") {
    return fail("CANCELED", "Assinatura cancelada não pode ser renovada");
  }

  const now = new Date();

  const [otherActive] = await db
    .select({ id: subscriptions.id })
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.clientId, subscription.clientId),
        eq(subscriptions.status, "ACTIVE"),
        gte(subscriptions.cycleEnd, now),
        ne(subscriptions.id, subscription.id),
      ),
    )
    .limit(1);

  if (otherActive) {
    return fail(
      "ALREADY_ACTIVE",
      "Já existe uma assinatura mais recente ativa",
    );
  }

  const [plan] = await db
    .select()
    .from(plans)
    .where(eq(plans.id, subscription.planId))
    .limit(1);

  if (!plan) {
    return fail("PLAN_UNAVAILABLE", "Plano indisponível");
  }

  // Renovação imediata: o novo ciclo começa agora. Assim não existe janela
  // sem cobertura entre o fim do ciclo antigo e o início do novo.
  const cycleStart = now;

  const created = await db.transaction(async (tx) => {
    await tx
      .update(subscriptions)
      .set({ status: "ENDED" })
      .where(eq(subscriptions.id, subscription.id));

    const [next] = await tx
      .insert(subscriptions)
      .values({
        clientId: subscription.clientId,
        planId: subscription.planId,
        cycleStart,
        cycleEnd: addDays(cycleStart, plan.cycleDays),
        quotaTotal: plan.quota,
        usedCount: 0,
        status: "ACTIVE",
        renewedFromId: subscription.id,
      })
      .returning({ id: subscriptions.id });

    return next;
  });

  return ok(created);
}

export async function cancelSubscriptionAsActor(
  actor: SessionUser,
  id: string,
): Promise<ActionResult<{ id: string }>> {
  const denied = ownerGuard(
    actor,
    "Apenas o dono pode gerenciar assinaturas",
  );

  if (denied) {
    return denied;
  }

  const [updated] = await db
    .update(subscriptions)
    .set({ status: "CANCELED" })
    .where(
      and(
        eq(subscriptions.id, id),
        eq(subscriptions.status, "ACTIVE"),
      ),
    )
    .returning({ id: subscriptions.id });

  if (!updated) {
    return fail("NOT_FOUND", "Assinatura ativa não encontrada");
  }

  return ok(updated);
}
