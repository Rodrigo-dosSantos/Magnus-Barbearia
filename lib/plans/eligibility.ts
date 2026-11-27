import {
  and,
  desc,
  eq,
  gt,
  gte,
  isNull,
  lte,
  sql as drizzleSql,
} from "drizzle-orm";
import { db } from "@/db";
import {
  appointments,
  clients,
  planServices,
  plans,
  services,
  subscriptions,
} from "@/db/schema";
import { computeQuota } from "./quota";

export type Executor = Pick<typeof db, "select">;

export type PlanEligibility = {
  isSubscriber: boolean;
  serviceCovered: boolean;
  covered: boolean;
  subscriptionId: string | null;
  planId: string | null;
  planName: string | null;
  quotaTotal: number;
  usedCount: number;
  pendingCoveredUses: number;
  remainingUses: number;
  usageCost: number;
  reason:
    | "OK"
    | "NOT_SUBSCRIBER"
    | "SERVICE_NOT_COVERED"
    | "QUOTA_EXHAUSTED";
};

const emptyEligibility: PlanEligibility = {
  isSubscriber: false,
  serviceCovered: false,
  covered: false,
  subscriptionId: null,
  planId: null,
  planName: null,
  quotaTotal: 0,
  usedCount: 0,
  pendingCoveredUses: 0,
  remainingUses: 0,
  usageCost: 1,
  reason: "NOT_SUBSCRIBER",
};

async function computeEligibility(
  executor: Executor,
  input: { phoneE164: string; serviceId: string; now?: Date },
  lockSubscription: boolean,
): Promise<PlanEligibility> {
  const now = input.now ?? new Date();

  const [client] = await executor
    .select()
    .from(clients)
    .where(eq(clients.phoneE164, input.phoneE164))
    .limit(1);

  if (!client) {
    return emptyEligibility;
  }

  const [service] = await executor
    .select()
    .from(services)
    .where(eq(services.id, input.serviceId))
    .limit(1);

  if (!service) {
    return emptyEligibility;
  }

  const subscriptionQuery = executor
    .select({
      id: subscriptions.id,
      planId: subscriptions.planId,
      quotaTotal: subscriptions.quotaTotal,
      usedCount: subscriptions.usedCount,
      cycleStart: subscriptions.cycleStart,
      cycleEnd: subscriptions.cycleEnd,
      planName: plans.name,
      planActive: plans.active,
    })
    .from(subscriptions)
    .innerJoin(plans, eq(subscriptions.planId, plans.id))
    .where(
      and(
        eq(subscriptions.clientId, client.id),
        eq(subscriptions.status, "ACTIVE"),
        lte(subscriptions.cycleStart, now),
        gte(subscriptions.cycleEnd, now),
      ),
    )
    .orderBy(desc(subscriptions.cycleStart));

  const [subscription] = lockSubscription
    ? await subscriptionQuery.for("update").limit(1)
    : await subscriptionQuery.limit(1);

  if (!subscription || !subscription.planActive) {
    return emptyEligibility;
  }

  const [coverage] = await executor
    .select({ serviceId: planServices.serviceId })
    .from(planServices)
    .where(
      and(
        eq(planServices.planId, subscription.planId),
        eq(planServices.serviceId, input.serviceId),
      ),
    )
    .limit(1);

  const [pending] = await executor
    .select({
      total: drizzleSql<number>`coalesce(sum(${appointments.planUsageCost}), 0)::int`,
    })
    .from(appointments)
    .where(
      and(
        eq(appointments.subscriptionId, subscription.id),
        eq(appointments.status, "PENDING"),
        eq(appointments.coveredByPlan, true),
        isNull(appointments.planConsumedAt),
        gt(appointments.expiresAt, now),
      ),
    );

  const pendingCoveredUses = pending?.total ?? 0;
  const usageCost = service.planUsageCost;
  const quota = computeQuota({
    quotaTotal: subscription.quotaTotal,
    usedCount: subscription.usedCount,
    pendingCoveredUses,
    usageCost,
  });

  const serviceCovered = Boolean(coverage);
  const covered = serviceCovered && quota.available;

  const reason: PlanEligibility["reason"] = !serviceCovered
    ? "SERVICE_NOT_COVERED"
    : quota.available
      ? "OK"
      : "QUOTA_EXHAUSTED";

  return {
    isSubscriber: true,
    serviceCovered,
    covered,
    subscriptionId: subscription.id,
    planId: subscription.planId,
    planName: subscription.planName,
    quotaTotal: subscription.quotaTotal,
    usedCount: subscription.usedCount,
    pendingCoveredUses,
    remainingUses: quota.remainingUses,
    usageCost,
    reason,
  };
}

export async function getPlanEligibility(
  input: { phoneE164: string; serviceId: string; now?: Date },
  executor: Executor = db,
): Promise<PlanEligibility> {
  return computeEligibility(executor, input, false);
}

export async function reserveQuotaForBooking(
  executor: Executor,
  input: { phoneE164: string; serviceId: string; now?: Date },
): Promise<PlanEligibility> {
  return computeEligibility(executor, input, true);
}
