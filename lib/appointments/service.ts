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
  subscriptions,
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
import { getPlanEligibility } from "@/lib/plans/eligibility";
import { idSchema } from "@/lib/validation/id";
import { consumeQuota, refundQuota } from "@/lib/plans/quota-actions";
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

type TransitionOptions = {
  reason?: string;
  overrideCoverage?: boolean;
};

type TransitionOutcome =
  | { kind: "ok"; id: string; status: AppointmentStatus }
  | { kind: "not_found" }
  | { kind: "forbidden" }
  | { kind: "invalid"; message: string }
  | { kind: "quota"; message: string }
  | { kind: "expired" };

export async function transitionAppointment(
  actor: SessionUser,
  id: string,
  to: TransitionTarget,
  options: TransitionOptions = {},
): Promise<ActionResult<{ id: string; status: AppointmentStatus }>> {
  if (!idSchema.safeParse(id).success) {
    return fail("VALIDATION", "Agendamento inválido");
  }

  const outcome = await db.transaction(
    async (tx): Promise<TransitionOutcome> => {
      const [appointment] = await tx
        .select()
        .from(appointments)
        .where(eq(appointments.id, id))
        .for("update")
        .limit(1);

      if (!appointment) {
        return { kind: "not_found" };
      }

      const now = new Date();

      if (
        appointment.status === "PENDING" &&
        appointment.expiresAt &&
        appointment.expiresAt <= now
      ) {
        await tx
          .update(appointments)
          .set({ status: "EXPIRED" })
          .where(
            and(
              eq(appointments.id, appointment.id),
              eq(appointments.status, "PENDING"),
            ),
          );

        return { kind: "expired" };
      }

      try {
        assertBarberScope(actor, appointment.barberId);
      } catch (error) {
        if (forbidden(error)) {
          return { kind: "forbidden" };
        }

        throw error;
      }

      try {
        assertTransition(appointment.status, to);
      } catch (error) {
        if (error instanceof InvalidTransitionError) {
          return { kind: "invalid", message: error.message };
        }

        throw error;
      }

      const patch: Partial<typeof appointments.$inferInsert> = { status: to };

      if (to === "CONFIRMED") {
        if (appointment.coveredByPlan && !options.overrideCoverage) {
          const consumed = await consumeQuota(tx, appointment.id, now);

          if (!consumed.ok) {
            return { kind: "quota", message: consumed.message };
          }
        } else if (appointment.coveredByPlan && options.overrideCoverage) {
          patch.coveredByPlan = false;
          patch.subscriptionId = null;
          patch.planConsumedAt = null;
        }

        patch.confirmedAt = now;
      }

      if (to === "CANCELED") {
        await refundQuota(tx, appointment.id);
        patch.canceledAt = now;
        patch.canceledBy = actor.id;

        if (options.reason) {
          patch.notes = appointment.notes
            ? `${appointment.notes}\nCancelado: ${options.reason}`
            : `Cancelado: ${options.reason}`;
        }
      }

      const [updated] = await tx
        .update(appointments)
        .set(patch)
        .where(
          and(
            eq(appointments.id, appointment.id),
            eq(appointments.status, appointment.status),
          ),
        )
        .returning({ id: appointments.id, status: appointments.status });

      if (!updated) {
        return {
          kind: "invalid",
          message:
            "O agendamento mudou enquanto você operava. Recarregue a página.",
        };
      }

      return { kind: "ok", id: updated.id, status: updated.status };
    },
  );

  switch (outcome.kind) {
    case "not_found":
      return fail("NOT_FOUND", "Agendamento não encontrado");
    case "forbidden":
      return fail("FORBIDDEN", "Você só pode alterar a própria agenda");
    case "invalid":
      return fail("INVALID_TRANSITION", outcome.message);
    case "quota":
      return fail("QUOTA_EXHAUSTED", outcome.message);
    case "expired":
      return fail(
        "EXPIRED",
        "Este pedido expirou e o horário voltou a ficar livre.",
      );
    default:
      return ok({ id: outcome.id, status: outcome.status });
  }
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
  const eligibility = await getPlanEligibility({
    phoneE164: phone,
    serviceId: parsed.data.serviceId,
    now,
  });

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

      let coveredByPlan = false;
      let subscriptionId: string | null = null;
      let planConsumedAt: Date | null = null;

      if (eligibility.covered && eligibility.subscriptionId) {
        const [subscription] = await tx
          .select()
          .from(subscriptions)
          .where(eq(subscriptions.id, eligibility.subscriptionId))
          .for("update")
          .limit(1);

        if (
          subscription &&
          subscription.status === "ACTIVE" &&
          subscription.usedCount + service.planUsageCost <=
            subscription.quotaTotal
        ) {
          await tx
            .update(subscriptions)
            .set({
              usedCount:
                subscription.usedCount + service.planUsageCost,
            })
            .where(eq(subscriptions.id, subscription.id));

          coveredByPlan = true;
          subscriptionId = subscription.id;
          planConsumedAt = now;
        }
      }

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
          coveredByPlan,
          subscriptionId,
          planConsumedAt,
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
