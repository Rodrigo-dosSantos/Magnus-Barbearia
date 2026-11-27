import { addDays } from "date-fns";
import { fromZonedTime } from "date-fns-tz";
import { and, eq, gt, lt, or } from "drizzle-orm";
import { db } from "@/db";
import {
  appointments,
  barbers,
  businessHours,
  services,
  timeBlocks,
} from "@/db/schema";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { expireStalePending } from "@/lib/booking/expire";
import { getAvailableSlots } from "@/lib/scheduling/slots";
import type { Slot } from "@/lib/scheduling/types";
import { getSettings } from "@/lib/settings";
import { availabilityRequestSchema } from "@/lib/validation/booking";

export type AvailabilityRequest = {
  barberId: string;
  serviceId: string;
  date: string;
};

export async function getAvailabilityForDate(
  input: AvailabilityRequest,
): Promise<ActionResult<Slot[]>> {
  const parsed = availabilityRequestSchema.safeParse(input);

  if (!parsed.success) {
    return fail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Consulta inválida",
    );
  }

  const now = new Date();
  const settings = await getSettings();

  // Varredura oportunista: pendentes vencidos não podem bloquear a agenda.
  await db.transaction((tx) =>
    expireStalePending(tx, input.barberId, now),
  );

  const [service] = await db
    .select()
    .from(services)
    .where(and(eq(services.id, input.serviceId), eq(services.active, true)))
    .limit(1);

  if (!service) {
    return fail("SERVICE_UNAVAILABLE", "Serviço indisponível");
  }

  const [barber] = await db
    .select()
    .from(barbers)
    .where(and(eq(barbers.id, input.barberId), eq(barbers.active, true)))
    .limit(1);

  if (!barber) {
    return fail("BARBER_UNAVAILABLE", "Barbeiro indisponível");
  }

  const hours = await db
    .select()
    .from(businessHours)
    .where(eq(businessHours.active, true));

  const dayStart = fromZonedTime(
    `${input.date}T00:00:00`,
    settings.timezone,
  );
  const dayEnd = addDays(dayStart, 1);

  const appointmentRows = await db
    .select({
      startsAt: appointments.startsAt,
      endsAt: appointments.endsAt,
    })
    .from(appointments)
    .where(
      and(
        eq(appointments.barberId, input.barberId),
        lt(appointments.startsAt, dayEnd),
        gt(appointments.endsAt, dayStart),
        or(
          eq(appointments.status, "CONFIRMED"),
          and(
            eq(appointments.status, "PENDING"),
            gt(appointments.expiresAt, now),
          ),
        ),
      ),
    );

  const blockRows = await db
    .select({ startsAt: timeBlocks.startsAt, endsAt: timeBlocks.endsAt })
    .from(timeBlocks)
    .where(
      and(
        eq(timeBlocks.barberId, input.barberId),
        lt(timeBlocks.startsAt, dayEnd),
        gt(timeBlocks.endsAt, dayStart),
      ),
    );

  const busy = [...appointmentRows, ...blockRows].map((row) => ({
    start: row.startsAt,
    end: row.endsAt,
  }));

  const slots = getAvailableSlots({
    windows: hours.map((hour) => ({
      weekday: hour.weekday,
      opensAt: hour.opensAt,
      closesAt: hour.closesAt,
    })),
    busy,
    serviceDurationMin: service.durationMin,
    date: input.date,
    now,
    settings: {
      timezone: settings.timezone,
      slotGridMinutes: settings.slotGridMinutes,
      minLeadMinutes: settings.minLeadMinutes,
      horizonDays: settings.horizonDays,
    },
  });

  return ok(slots);
}
