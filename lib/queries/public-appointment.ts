import { eq } from "drizzle-orm";
import { db } from "@/db";
import { appointments, barbers, clients, plans, services, subscriptions } from "@/db/schema";

export type PublicAppointment = {
  id: string;
  token: string;
  status: string;
  startsAt: Date;
  endsAt: Date;
  expiresAt: Date | null;
  serviceName: string;
  durationMin: number;
  priceCents: number;
  barberName: string;
  barberWhatsapp: string;
  clientName: string;
  clientPhone: string;
  coveredByPlan: boolean;
  planName: string | null;
  planQuota: number | null;
  planUsed: number | null;
  planUsageCost: number;
  planConsumedAt: Date | null;
};

export async function getAppointmentByToken(
  token: string,
): Promise<PublicAppointment | null> {
  const [row] = await db
    .select({
      id: appointments.id,
      token: appointments.token,
      status: appointments.status,
      startsAt: appointments.startsAt,
      endsAt: appointments.endsAt,
      expiresAt: appointments.expiresAt,
      serviceName: services.name,
      durationMin: services.durationMin,
      priceCents: services.priceCents,
      barberName: barbers.name,
      barberWhatsapp: barbers.whatsappE164,
      clientName: clients.name,
      clientPhone: clients.phoneE164,
      coveredByPlan: appointments.coveredByPlan,
      planName: plans.name,
      planQuota: subscriptions.quotaTotal,
      planUsed: subscriptions.usedCount,
      planUsageCost: appointments.planUsageCost,
      planConsumedAt: appointments.planConsumedAt,
    })
    .from(appointments)
    .innerJoin(clients, eq(appointments.clientId, clients.id))
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .innerJoin(barbers, eq(appointments.barberId, barbers.id))
    .leftJoin(subscriptions, eq(appointments.subscriptionId, subscriptions.id))
    .leftJoin(plans, eq(subscriptions.planId, plans.id))
    .where(eq(appointments.token, token))
    .limit(1);

  return row ?? null;
}
