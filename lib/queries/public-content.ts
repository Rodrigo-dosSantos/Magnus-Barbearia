import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  businessHours,
  planServices,
  plans,
  services,
} from "@/db/schema";
import { getSettings, type Settings } from "@/lib/settings";

export type PublicService = {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  durationMin: number;
  kind: "INDIVIDUAL" | "COMBO";
};

export type PublicPlan = {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  quota: number;
  cycleDays: number;
  services: string[];
};

export type PublicHour = {
  weekday: number;
  opensAt: string;
  closesAt: string;
};

export type PublicContent = {
  settings: Settings;
  services: PublicService[];
  plans: PublicPlan[];
  hours: PublicHour[];
};

export async function getPublicContent(): Promise<PublicContent> {
  const [settings, serviceRows, planRows, coverageRows, hourRows] =
    await Promise.all([
      getSettings(),
      db
        .select()
        .from(services)
        .where(eq(services.active, true))
        .orderBy(asc(services.displayOrder), asc(services.name)),
      db
        .select()
        .from(plans)
        .where(eq(plans.active, true))
        .orderBy(asc(plans.priceCents), asc(plans.name)),
      db
        .select({
          planId: planServices.planId,
          serviceName: services.name,
        })
        .from(planServices)
        .innerJoin(services, eq(planServices.serviceId, services.id)),
      db
        .select()
        .from(businessHours)
        .where(eq(businessHours.active, true))
        .orderBy(asc(businessHours.weekday), asc(businessHours.opensAt)),
    ]);

  return {
    settings,
    services: serviceRows.map((service) => ({
      id: service.id,
      name: service.name,
      description: service.description,
      priceCents: service.priceCents,
      durationMin: service.durationMin,
      kind: service.kind,
    })),
    plans: planRows.map((plan) => ({
      id: plan.id,
      name: plan.name,
      description: plan.description,
      priceCents: plan.priceCents,
      quota: plan.quota,
      cycleDays: plan.cycleDays,
      services: coverageRows
        .filter((row) => row.planId === plan.id)
        .map((row) => row.serviceName),
    })),
    hours: hourRows.map((hour) => ({
      weekday: hour.weekday,
      opensAt: hour.opensAt,
      closesAt: hour.closesAt,
    })),
  };
}
