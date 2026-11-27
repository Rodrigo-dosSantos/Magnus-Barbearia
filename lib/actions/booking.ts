"use server";

import { headers } from "next/headers";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import {
  createPublicBookingCore,
  type CreatedBooking,
} from "@/lib/booking/create";
import { normalizePhoneBR } from "@/lib/phone";
import { getPlanEligibility } from "@/lib/plans/eligibility";
import {
  getAvailabilityForDate,
  type AvailabilityRequest,
} from "@/lib/queries/availability";
import type { Slot } from "@/lib/scheduling/types";
import {
  availabilityRequestSchema,
  planCoverageRequestSchema,
  type PublicBookingInput,
} from "@/lib/validation/booking";

async function resolveIp(): Promise<string> {
  try {
    const headerList = await headers();

    return (
      headerList.get("x-real-ip") ||
      headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "local"
    );
  } catch {
    return "local";
  }
}

export async function getAvailabilityAction(
  input: AvailabilityRequest,
): Promise<ActionResult<Slot[]>> {
  const parsed = availabilityRequestSchema.safeParse(input);

  if (!parsed.success) {
    return fail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Consulta inválida",
    );
  }

  return getAvailabilityForDate(parsed.data);
}

export async function createPublicBooking(
  input: PublicBookingInput,
): Promise<ActionResult<CreatedBooking>> {
  return createPublicBookingCore(input, { ip: await resolveIp() });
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
  const parsed = planCoverageRequestSchema.safeParse(input);

  if (!parsed.success) {
    return fail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Consulta inválida",
    );
  }

  const phone = normalizePhoneBR(parsed.data.phone);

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
    serviceId: parsed.data.serviceId,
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
