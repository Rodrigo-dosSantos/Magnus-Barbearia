import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { planServices, plans, services } from "@/db/schema";

export type PlanWithServices = {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  quota: number;
  cycleDays: number;
  active: boolean;
  services: { id: string; name: string }[];
};

export async function getPlansWithServices(): Promise<PlanWithServices[]> {
  const planRows = await db
    .select()
    .from(plans)
    .orderBy(desc(plans.active), asc(plans.name));

  const coverage = await db
    .select({
      planId: planServices.planId,
      serviceId: services.id,
      serviceName: services.name,
    })
    .from(planServices)
    .innerJoin(services, eq(planServices.serviceId, services.id));

  return planRows.map((plan) => ({
    id: plan.id,
    name: plan.name,
    description: plan.description,
    priceCents: plan.priceCents,
    quota: plan.quota,
    cycleDays: plan.cycleDays,
    active: plan.active,
    services: coverage
      .filter((row) => row.planId === plan.id)
      .map((row) => ({ id: row.serviceId, name: row.serviceName })),
  }));
}

export async function getActivePlans() {
  return db
    .select({
      id: plans.id,
      name: plans.name,
      quota: plans.quota,
      cycleDays: plans.cycleDays,
      priceCents: plans.priceCents,
    })
    .from(plans)
    .where(eq(plans.active, true))
    .orderBy(asc(plans.name));
}
