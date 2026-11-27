import { asc, desc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  appointments,
  barbers,
  clients,
  plans,
  services,
  subscriptions,
  users,
} from "@/db/schema";
import type { AppointmentStatus } from "@/db/schema";

export async function getAllServices() {
  return db
    .select()
    .from(services)
    .orderBy(
      desc(services.active),
      asc(services.displayOrder),
      asc(services.name),
    );
}

export type BarberWithLogin = {
  id: string;
  name: string;
  whatsappE164: string;
  bio: string | null;
  photoUrl: string | null;
  active: boolean;
  displayOrder: number;
  email: string | null;
};

export async function getAllBarbers(): Promise<BarberWithLogin[]> {
  const rows = await db
    .select({
      id: barbers.id,
      name: barbers.name,
      whatsappE164: barbers.whatsappE164,
      bio: barbers.bio,
      photoUrl: barbers.photoUrl,
      active: barbers.active,
      displayOrder: barbers.displayOrder,
      email: users.email,
    })
    .from(barbers)
    .leftJoin(users, eq(users.barberId, barbers.id))
    .orderBy(
      desc(barbers.active),
      asc(barbers.displayOrder),
      asc(barbers.name),
    );

  return rows;
}

export async function listClients(query?: string) {
  const term = query?.trim();

  return db
    .select()
    .from(clients)
    .where(
      term
        ? or(ilike(clients.name, `%${term}%`), ilike(clients.phoneE164, `%${term}%`))
        : undefined,
    )
    .orderBy(asc(clients.name))
    .limit(100);
}

export type ClientHistoryItem = {
  id: string;
  startsAt: Date;
  status: AppointmentStatus;
  serviceName: string;
  barberName: string;
  coveredByPlan: boolean;
  priceCents: number;
};

export type ClientSubscriptionItem = {
  id: string;
  planName: string;
  status: string;
  cycleStart: Date;
  cycleEnd: Date;
  quotaTotal: number;
  usedCount: number;
};

export type ClientDetail = {
  client: typeof clients.$inferSelect;
  history: ClientHistoryItem[];
  subscriptions: ClientSubscriptionItem[];
};

export async function getClientDetail(id: string): Promise<ClientDetail | null> {
  if (!z.string().uuid().safeParse(id).success) {
    return null;
  }

  const [client] = await db
    .select()
    .from(clients)
    .where(eq(clients.id, id))
    .limit(1);

  if (!client) {
    return null;
  }

  const [history, clientSubscriptions] = await Promise.all([
    db
      .select({
        id: appointments.id,
        startsAt: appointments.startsAt,
        status: appointments.status,
        serviceName: services.name,
        barberName: barbers.name,
        coveredByPlan: appointments.coveredByPlan,
        priceCents: services.priceCents,
      })
      .from(appointments)
      .innerJoin(services, eq(appointments.serviceId, services.id))
      .innerJoin(barbers, eq(appointments.barberId, barbers.id))
      .where(eq(appointments.clientId, id))
      .orderBy(desc(appointments.startsAt)),
    db
      .select({
        id: subscriptions.id,
        planName: plans.name,
        status: subscriptions.status,
        cycleStart: subscriptions.cycleStart,
        cycleEnd: subscriptions.cycleEnd,
        quotaTotal: subscriptions.quotaTotal,
        usedCount: subscriptions.usedCount,
      })
      .from(subscriptions)
      .innerJoin(plans, eq(subscriptions.planId, plans.id))
      .where(eq(subscriptions.clientId, id))
      .orderBy(desc(subscriptions.cycleStart)),
  ]);

  return { client, history, subscriptions: clientSubscriptions };
}
