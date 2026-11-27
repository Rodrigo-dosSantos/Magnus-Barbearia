"use server";

import { addMinutes } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { appointments, barbers, clients, services } from "@/db/schema";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { expireStalePending } from "@/lib/booking/expire";
import { normalizePhoneBR } from "@/lib/phone";
import { getPlanEligibility } from "@/lib/plans/eligibility";
import {
  getAvailabilityForDate,
  type AvailabilityRequest,
} from "@/lib/queries/availability";
import { checkRateLimit } from "@/lib/rate-limit";
import type { Slot } from "@/lib/scheduling/types";
import { getSettings } from "@/lib/settings";
import {
  publicBookingSchema,
  type PublicBookingInput,
} from "@/lib/validation/booking";

export type CreatedBooking = {
  id: string;
  token: string;
  startsAt: string;
  expiresAt: string;
};

async function resolveIp(): Promise<string> {
  try {
    const headerList = await headers();
    return (
      headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      headerList.get("x-real-ip") ||
      "local"
    );
  } catch {
    return "local";
  }
}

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

export async function getAvailabilityAction(
  input: AvailabilityRequest,
): Promise<ActionResult<Slot[]>> {
  return getAvailabilityForDate(input);
}

export async function createPublicBooking(
  input: PublicBookingInput,
  options: { ip?: string } = {},
): Promise<ActionResult<CreatedBooking>> {
  const parsed = publicBookingSchema.safeParse(input);

  if (!parsed.success) {
    return fail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Dados inválidos",
    );
  }

  const phone = normalizePhoneBR(parsed.data.phone);

  if (!phone) {
    return fail("VALIDATION", "Informe um WhatsApp válido com DDD");
  }

  const startsAt = new Date(parsed.data.startsAt);

  if (Number.isNaN(startsAt.getTime())) {
    return fail("VALIDATION", "Horário inválido");
  }

  const now = new Date();
  const ip = options.ip ?? (await resolveIp());

  const ipAllowed = await checkRateLimit(`booking:${ip}`, 10, 60 * 60);

  if (!ipAllowed) {
    return fail(
      "RATE_LIMITED",
      "Muitas solicitações deste aparelho. Tente novamente mais tarde.",
    );
  }

  const phoneAllowed = await checkRateLimit(
    `booking:phone:${phone}`,
    6,
    60 * 60,
  );

  if (!phoneAllowed) {
    return fail(
      "RATE_LIMITED",
      "Muitas solicitações para este WhatsApp. Tente novamente mais tarde.",
    );
  }

  const [service] = await db
    .select()
    .from(services)
    .where(
      and(
        eq(services.id, parsed.data.serviceId),
        eq(services.active, true),
      ),
    )
    .limit(1);

  if (!service) {
    return fail("SERVICE_UNAVAILABLE", "Serviço indisponível");
  }

  const [barber] = await db
    .select()
    .from(barbers)
    .where(
      and(
        eq(barbers.id, parsed.data.barberId),
        eq(barbers.active, true),
      ),
    )
    .limit(1);

  if (!barber) {
    return fail("BARBER_UNAVAILABLE", "Barbeiro indisponível");
  }

  const settings = await getSettings();
  const date = formatInTimeZone(
    startsAt,
    settings.timezone,
    "yyyy-MM-dd",
  );

  const eligibility = await getPlanEligibility({
    phoneE164: phone,
    serviceId: parsed.data.serviceId,
    now,
  });

  if (
    eligibility.isSubscriber &&
    eligibility.serviceCovered &&
    !eligibility.covered
  ) {
    return fail(
      "QUOTA_EXHAUSTED",
      "Seus usos do plano acabaram. Fale com o barbeiro para renovar ou agendar avulso.",
    );
  }

  const [existing] = await db
    .select({
      id: appointments.id,
      token: appointments.token,
      startsAt: appointments.startsAt,
      expiresAt: appointments.expiresAt,
    })
    .from(appointments)
    .innerJoin(clients, eq(appointments.clientId, clients.id))
    .where(
      and(
        eq(appointments.barberId, parsed.data.barberId),
        eq(appointments.startsAt, startsAt),
        eq(clients.phoneE164, phone),
        eq(appointments.status, "PENDING"),
        gt(appointments.expiresAt, now),
        gt(
          appointments.createdAt,
          new Date(now.getTime() - 10 * 60 * 1000),
        ),
      ),
    )
    .limit(1);

  if (existing?.expiresAt) {
    return ok({
      id: existing.id,
      token: existing.token,
      startsAt: existing.startsAt.toISOString(),
      expiresAt: existing.expiresAt.toISOString(),
    });
  }

  const availability = await getAvailabilityForDate({
    barberId: parsed.data.barberId,
    serviceId: parsed.data.serviceId,
    date,
  });

  if (!availability.ok) {
    return availability;
  }

  const slot = availability.data.find(
    (candidate) => candidate.start === startsAt.toISOString(),
  );

  if (!slot) {
    return fail(
      "SLOT_TAKEN",
      "Esse horário acabou de ser reservado. Escolha outro.",
    );
  }

  const token = randomBytes(24).toString("base64url");
  const expiresAt = new Date(
    now.getTime() + settings.pendingExpiryHours * 60 * 60 * 1000,
  );
  const endsAt = addMinutes(startsAt, service.durationMin);

  try {
    const created = await db.transaction(async (tx) => {
      await expireStalePending(tx, parsed.data.barberId, now);

      const [insertedClient] = await tx
        .insert(clients)
        .values({ name: parsed.data.name, phoneE164: phone })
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
          status: "PENDING",
          source: "PUBLIC",
          token,
          expiresAt,
          planUsageCost: service.planUsageCost,
          coveredByPlan: eligibility.covered,
          subscriptionId: eligibility.covered
            ? eligibility.subscriptionId
            : null,
        })
        .returning();

      return appointment;
    });

    return ok({
      id: created.id,
      token: created.token,
      startsAt: created.startsAt.toISOString(),
      expiresAt: (created.expiresAt ?? expiresAt).toISOString(),
    });
  } catch (error) {
    if (isExclusionViolation(error)) {
      return fail(
        "SLOT_TAKEN",
        "Esse horário acabou de ser reservado. Escolha outro.",
      );
    }

    throw error;
  }
}

export type PlanCoverageInfo = {
  isSubscriber: boolean;
  serviceCovered: boolean;
  covered: boolean;
  remainingUses: number;
  quotaTotal: number;
  planName: string | null;
  usageCost: number;
};

export async function checkPlanCoverageAction(input: {
  phone: string;
  serviceId: string;
}): Promise<ActionResult<PlanCoverageInfo>> {
  const phone = normalizePhoneBR(input.phone);

  if (!phone) {
    return ok({
      isSubscriber: false,
      serviceCovered: false,
      covered: false,
      remainingUses: 0,
      quotaTotal: 0,
      planName: null,
      usageCost: 1,
    });
  }

  const eligibility = await getPlanEligibility({
    phoneE164: phone,
    serviceId: input.serviceId,
  });

  return ok({
    isSubscriber: eligibility.isSubscriber,
    serviceCovered: eligibility.serviceCovered,
    covered: eligibility.covered,
    remainingUses: eligibility.remainingUses,
    quotaTotal: eligibility.quotaTotal,
    planName: eligibility.planName,
    usageCost: eligibility.usageCost,
  });
}
