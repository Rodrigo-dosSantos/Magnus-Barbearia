import { addDays } from "date-fns";
import { fromZonedTime } from "date-fns-tz";
import {
  and,
  asc,
  desc,
  eq,
  gt,
  ilike,
  lt,
  ne,
  notInArray,
  or,
} from "drizzle-orm";
import { db } from "@/db";
import {
  appointments,
  barbers,
  clients,
  services,
  timeBlocks,
} from "@/db/schema";
import type {
  AppointmentStatus,
  BookingSource,
} from "@/db/schema";
import { getSettings } from "@/lib/settings";
import { isRealDate } from "@/lib/validation/date";

export type AgendaAppointment = {
  id: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  barberId: string;
  barberName: string;
  serviceId: string;
  serviceName: string;
  durationMin: number;
  startsAt: Date;
  endsAt: Date;
  status: AppointmentStatus;
  source: BookingSource;
  coveredByPlan: boolean;
  expiresAt: Date | null;
};

export type AgendaBlock = {
  id: string;
  barberId: string;
  barberName: string;
  startsAt: Date;
  endsAt: Date;
  reason: string;
};

export type AgendaDay = {
  date: string;
  appointments: AgendaAppointment[];
  blocks: AgendaBlock[];
};

export type AgendaOptions = {
  barbers: { id: string; name: string }[];
  services: {
    id: string;
    name: string;
    durationMin: number;
    priceCents: number;
  }[];
};

export function shiftDate(date: string, days: number): string {
  const base = new Date(`${date}T12:00:00Z`);
  return addDays(base, days).toISOString().slice(0, 10);
}

async function dayRange(date: string): Promise<{ start: Date; end: Date }> {
  const settings = await getSettings();
  const start = fromZonedTime(`${date}T00:00:00`, settings.timezone);
  return { start, end: addDays(start, 1) };
}

export async function getAgendaDay(
  date: string,
  barberId: string | null = null,
): Promise<AgendaDay> {
  if (!isRealDate(date)) {
    return { date, appointments: [], blocks: [] };
  }

  const now = new Date();
  const { start, end } = await dayRange(date);

  const conditions = [
    lt(appointments.startsAt, end),
    gt(appointments.endsAt, start),
    notInArray(appointments.status, ["CANCELED", "EXPIRED"]),
    or(
      ne(appointments.status, "PENDING"),
      gt(appointments.expiresAt, now),
    ),
  ];

  if (barberId) {
    conditions.push(eq(appointments.barberId, barberId));
  }

  const rows = await db
    .select({
      id: appointments.id,
      clientId: appointments.clientId,
      clientName: clients.name,
      clientPhone: clients.phoneE164,
      barberId: appointments.barberId,
      barberName: barbers.name,
      serviceId: appointments.serviceId,
      serviceName: services.name,
      durationMin: services.durationMin,
      startsAt: appointments.startsAt,
      endsAt: appointments.endsAt,
      status: appointments.status,
      source: appointments.source,
      coveredByPlan: appointments.coveredByPlan,
      expiresAt: appointments.expiresAt,
    })
    .from(appointments)
    .innerJoin(clients, eq(appointments.clientId, clients.id))
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .innerJoin(barbers, eq(appointments.barberId, barbers.id))
    .where(and(...conditions))
    .orderBy(asc(appointments.startsAt));

  const blockConditions = [
    lt(timeBlocks.startsAt, end),
    gt(timeBlocks.endsAt, start),
  ];

  if (barberId) {
    blockConditions.push(eq(timeBlocks.barberId, barberId));
  }

  const blockRows = await db
    .select({
      id: timeBlocks.id,
      barberId: timeBlocks.barberId,
      barberName: barbers.name,
      startsAt: timeBlocks.startsAt,
      endsAt: timeBlocks.endsAt,
      reason: timeBlocks.reason,
    })
    .from(timeBlocks)
    .innerJoin(barbers, eq(timeBlocks.barberId, barbers.id))
    .where(and(...blockConditions))
    .orderBy(asc(timeBlocks.startsAt));

  return { date, appointments: rows, blocks: blockRows };
}

export async function getAgendaWeek(
  date: string,
  barberId: string | null = null,
): Promise<AgendaDay[]> {
  const days: AgendaDay[] = [];

  for (let offset = 0; offset < 7; offset += 1) {
    days.push(await getAgendaDay(shiftDate(date, offset), barberId));
  }

  return days;
}

export async function getPendingAppointments(
  barberId: string | null = null,
): Promise<AgendaAppointment[]> {
  const now = new Date();
  const conditions = [
    eq(appointments.status, "PENDING"),
    gt(appointments.expiresAt, now),
  ];

  if (barberId) {
    conditions.push(eq(appointments.barberId, barberId));
  }

  return db
    .select({
      id: appointments.id,
      clientId: appointments.clientId,
      clientName: clients.name,
      clientPhone: clients.phoneE164,
      barberId: appointments.barberId,
      barberName: barbers.name,
      serviceId: appointments.serviceId,
      serviceName: services.name,
      durationMin: services.durationMin,
      startsAt: appointments.startsAt,
      endsAt: appointments.endsAt,
      status: appointments.status,
      source: appointments.source,
      coveredByPlan: appointments.coveredByPlan,
      expiresAt: appointments.expiresAt,
    })
    .from(appointments)
    .innerJoin(clients, eq(appointments.clientId, clients.id))
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .innerJoin(barbers, eq(appointments.barberId, barbers.id))
    .where(and(...conditions))
    .orderBy(asc(appointments.expiresAt));
}

export async function getAgendaOptions(): Promise<AgendaOptions> {
  const [barberRows, serviceRows] = await Promise.all([
    db
      .select({ id: barbers.id, name: barbers.name })
      .from(barbers)
      .where(eq(barbers.active, true))
      .orderBy(asc(barbers.displayOrder), asc(barbers.name)),
    db
      .select({
        id: services.id,
        name: services.name,
        durationMin: services.durationMin,
        priceCents: services.priceCents,
      })
      .from(services)
      .where(eq(services.active, true))
      .orderBy(asc(services.displayOrder), asc(services.name)),
  ]);

  return { barbers: barberRows, services: serviceRows };
}

export async function getAppointmentsList(input: {
  barberId?: string | null;
  status?: AppointmentStatus | "ALL";
  query?: string;
}): Promise<AgendaAppointment[]> {
  const conditions = [];

  if (input.barberId) {
    conditions.push(eq(appointments.barberId, input.barberId));
  }

  if (input.status && input.status !== "ALL") {
    conditions.push(eq(appointments.status, input.status));
  }

  conditions.push(
    or(
      ne(appointments.status, "PENDING"),
      gt(appointments.expiresAt, new Date()),
    ),
  );

  if (input.query?.trim()) {
    const term = `%${input.query.trim()}%`;
    conditions.push(
      or(ilike(clients.name, term), ilike(clients.phoneE164, term)),
    );
  }

  return db
    .select({
      id: appointments.id,
      clientId: appointments.clientId,
      clientName: clients.name,
      clientPhone: clients.phoneE164,
      barberId: appointments.barberId,
      barberName: barbers.name,
      serviceId: appointments.serviceId,
      serviceName: services.name,
      durationMin: services.durationMin,
      startsAt: appointments.startsAt,
      endsAt: appointments.endsAt,
      status: appointments.status,
      source: appointments.source,
      coveredByPlan: appointments.coveredByPlan,
      expiresAt: appointments.expiresAt,
    })
    .from(appointments)
    .innerJoin(clients, eq(appointments.clientId, clients.id))
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .innerJoin(barbers, eq(appointments.barberId, barbers.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(appointments.startsAt))
    .limit(100);
}
