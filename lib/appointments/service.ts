import { addMinutes } from "date-fns";
import { fromZonedTime } from "date-fns-tz";
import { randomBytes } from "node:crypto";
import { and, eq, gt, inArray, lt } from "drizzle-orm";
import { db } from "@/db";
import {
  appointments,
  barbers,
  clients,
  services,
  timeBlocks,
} from "@/db/schema";
import type { AppointmentStatus } from "@/db/schema";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import {
  assertBarberScope,
  ForbiddenError,
  type SessionUser,
} from "@/lib/authz-guards";
import { expireStalePending } from "@/lib/booking/expire";
import { normalizePhoneBR } from "@/lib/phone";
import {
  assertTransition,
  InvalidTransitionError,
} from "@/lib/scheduling/transitions";
import { getSettings } from "@/lib/settings";
import {
  manualAppointmentSchema,
  timeBlockSchema,
  type ManualAppointmentInput,
  type TimeBlockInput,
} from "@/lib/validation/appointment";

type TransitionTarget = Extract<
  AppointmentStatus,
  "CONFIRMED" | "CANCELED" | "COMPLETED" | "NO_SHOW"
>;

type TransitionOptions = {
  reason?: string;
};

export type ManualAppointmentResult = {
  id: string;
  startsAt: string;
  endsAt: string;
};

export type TimeBlockResult = {
  id: string;
};

function isExclusionViolation(error: unknown): boolean {
  let current: unknown = error;

  for (let depth = 0; depth < 5 && current; depth += 1) {
    if (
      typeof current === "object" &&
      current !== null &&
      "code" in current &&
      (current as { code?: string }).code === "23P01"
    ) {
      return true;
    }

    current =
      typeof current === "object" && current !== null && "cause" in current
        ? (current as { cause?: unknown }).cause
        : undefined;
  }

  return false;
}

function forbidden(error: unknown): boolean {
  return error instanceof ForbiddenError;
}

export async function transitionAppointment(
  actor: SessionUser,
  id: string,
  to: TransitionTarget,
  options: TransitionOptions = {},
): Promise<ActionResult<{ id: string; status: AppointmentStatus }>> {
  const [appointment] = await db
    .select()
    .from(appointments)
    .where(eq(appointments.id, id))
    .limit(1);

  if (!appointment) {
    return fail("NOT_FOUND", "Agendamento não encontrado");
  }

  try {
    assertBarberScope(actor, appointment.barberId);
  } catch (error) {
    if (forbidden(error)) {
      return fail("FORBIDDEN", "Você só pode alterar a própria agenda");
    }

    throw error;
  }

  try {
    assertTransition(appointment.status, to);
  } catch (error) {
    if (error instanceof InvalidTransitionError) {
      return fail("INVALID_TRANSITION", error.message);
    }

    throw error;
  }

  const now = new Date();
  const patch: Partial<typeof appointments.$inferInsert> = { status: to };

  if (to === "CONFIRMED") {
    patch.confirmedAt = now;
  }

  if (to === "CANCELED") {
    patch.canceledAt = now;
    patch.canceledBy = actor.id;

    if (options.reason) {
      patch.notes = appointment.notes
        ? `${appointment.notes}\nCancelado: ${options.reason}`
        : `Cancelado: ${options.reason}`;
    }
  }

  const [updated] = await db
    .update(appointments)
    .set(patch)
    .where(
      and(
        eq(appointments.id, id),
        eq(appointments.status, appointment.status),
      ),
    )
    .returning({ id: appointments.id, status: appointments.status });

  if (!updated) {
    return fail(
      "INVALID_TRANSITION",
      "O agendamento mudou enquanto você operava. Recarregue a página.",
    );
  }

  return ok({ id: updated.id, status: updated.status });
}

export async function createManualAppointmentForActor(
  actor: SessionUser,
  input: ManualAppointmentInput,
): Promise<ActionResult<ManualAppointmentResult>> {
  const parsed = manualAppointmentSchema.safeParse(input);

  if (!parsed.success) {
    return fail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Dados inválidos",
    );
  }

  try {
    assertBarberScope(actor, parsed.data.barberId);
  } catch (error) {
    if (forbidden(error)) {
      return fail("FORBIDDEN", "Você só pode agendar na própria agenda");
    }

    throw error;
  }

  const phone = normalizePhoneBR(parsed.data.clientPhone);

  if (!phone) {
    return fail("VALIDATION", "Informe um WhatsApp válido com DDD");
  }

  const [service] = await db
    .select()
    .from(services)
    .where(
      and(eq(services.id, parsed.data.serviceId), eq(services.active, true)),
    )
    .limit(1);

  if (!service) {
    return fail("SERVICE_UNAVAILABLE", "Serviço indisponível");
  }

  const [barber] = await db
    .select()
    .from(barbers)
    .where(
      and(eq(barbers.id, parsed.data.barberId), eq(barbers.active, true)),
    )
    .limit(1);

  if (!barber) {
    return fail("BARBER_UNAVAILABLE", "Barbeiro indisponível");
  }

  const settings = await getSettings();
  const startsAt = fromZonedTime(
    `${parsed.data.date}T${parsed.data.time}:00`,
    settings.timezone,
  );
  const endsAt = addMinutes(startsAt, service.durationMin);
  const now = new Date();

  try {
    const created = await db.transaction(async (tx) => {
      await expireStalePending(tx, parsed.data.barberId, now);

      const [appointmentConflict] = await tx
        .select({ id: appointments.id })
        .from(appointments)
        .where(
          and(
            eq(appointments.barberId, parsed.data.barberId),
            lt(appointments.startsAt, endsAt),
            gt(appointments.endsAt, startsAt),
            inArray(appointments.status, ["PENDING", "CONFIRMED"]),
          ),
        )
        .limit(1);

      if (appointmentConflict) {
        return null;
      }

      const [blockConflict] = await tx
        .select({ id: timeBlocks.id })
        .from(timeBlocks)
        .where(
          and(
            eq(timeBlocks.barberId, parsed.data.barberId),
            lt(timeBlocks.startsAt, endsAt),
            gt(timeBlocks.endsAt, startsAt),
          ),
        )
        .limit(1);

      if (blockConflict) {
        return null;
      }

      const [insertedClient] = await tx
        .insert(clients)
        .values({ name: parsed.data.clientName, phoneE164: phone })
        .onConflictDoNothing({ target: clients.phoneE164 })
        .returning();

      const client =
        insertedClient ??
        (
          await tx
            .select()
            .from(clients)
            .where(eq(clients.phoneE164, phone))
            .limit(1)
        )[0];

      const [appointment] = await tx
        .insert(appointments)
        .values({
          clientId: client.id,
          barberId: parsed.data.barberId,
          serviceId: parsed.data.serviceId,
          startsAt,
          endsAt,
          status: "CONFIRMED",
          source: "ADMIN",
          token: randomBytes(24).toString("base64url"),
          confirmedAt: now,
          notes: parsed.data.notes || null,
          planUsageCost: service.planUsageCost,
        })
        .returning();

      return appointment;
    });

    if (!created) {
      return fail(
        "SLOT_TAKEN",
        "Já existe agendamento ou bloqueio nesse horário",
      );
    }

    return ok({
      id: created.id,
      startsAt: created.startsAt.toISOString(),
      endsAt: created.endsAt.toISOString(),
    });
  } catch (error) {
    if (isExclusionViolation(error)) {
      return fail(
        "SLOT_TAKEN",
        "Já existe agendamento nesse horário para este barbeiro",
      );
    }

    throw error;
  }
}

export async function createTimeBlockForActor(
  actor: SessionUser,
  input: TimeBlockInput,
): Promise<ActionResult<TimeBlockResult>> {
  const parsed = timeBlockSchema.safeParse(input);

  if (!parsed.success) {
    return fail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Dados inválidos",
    );
  }

  try {
    assertBarberScope(actor, parsed.data.barberId);
  } catch (error) {
    if (forbidden(error)) {
      return fail("FORBIDDEN", "Você só pode bloquear a própria agenda");
    }

    throw error;
  }

  const settings = await getSettings();
  const startsAt = fromZonedTime(
    `${parsed.data.date}T${parsed.data.startsAt}:00`,
    settings.timezone,
  );
  const endsAt = fromZonedTime(
    `${parsed.data.date}T${parsed.data.endsAt}:00`,
    settings.timezone,
  );
  const now = new Date();

  const created = await db.transaction(async (tx) => {
    await expireStalePending(tx, parsed.data.barberId, now);

    const [appointmentConflict] = await tx
      .select({ id: appointments.id })
      .from(appointments)
      .where(
        and(
          eq(appointments.barberId, parsed.data.barberId),
          lt(appointments.startsAt, endsAt),
          gt(appointments.endsAt, startsAt),
          inArray(appointments.status, ["PENDING", "CONFIRMED"]),
        ),
      )
      .limit(1);

    if (appointmentConflict) {
      return null;
    }

    const [blockConflict] = await tx
      .select({ id: timeBlocks.id })
      .from(timeBlocks)
      .where(
        and(
          eq(timeBlocks.barberId, parsed.data.barberId),
          lt(timeBlocks.startsAt, endsAt),
          gt(timeBlocks.endsAt, startsAt),
        ),
      )
      .limit(1);

    if (blockConflict) {
      return null;
    }

    const [block] = await tx
      .insert(timeBlocks)
      .values({
        barberId: parsed.data.barberId,
        startsAt,
        endsAt,
        reason: parsed.data.reason,
        createdByUserId: actor.id,
      })
      .returning();

    return block;
  });

  if (!created) {
    return fail(
      "SLOT_TAKEN",
      "Já existe agendamento ou bloqueio nesse período",
    );
  }

  return ok({ id: created.id });
}
