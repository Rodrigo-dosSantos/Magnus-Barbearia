"use server";

import { revalidatePath } from "next/cache";
import {
  createManualAppointmentForActor,
  createTimeBlockForActor,
  transitionAppointment,
  type ManualAppointmentResult,
  type TimeBlockResult,
} from "@/lib/appointments/service";
import { requireUser } from "@/lib/authz";
import type { AppointmentStatus } from "@/db/schema";
import { fail, type ActionResult } from "@/lib/action-result";
import { idSchema } from "@/lib/validation/id";
import { z } from "zod";
import type {
  ManualAppointmentInput,
  TimeBlockInput,
} from "@/lib/validation/appointment";

function revalidateAgenda(): void {
  revalidatePath("/admin");
  revalidatePath("/admin/agenda");
  revalidatePath("/admin/agendamentos");
  revalidatePath("/agendar");
}

export async function confirmAppointment(
  id: string,
  options: { overrideCoverage?: boolean } = {},
): Promise<ActionResult<{ id: string; status: AppointmentStatus }>> {
  if (!idSchema.safeParse(id).success) {
    return fail("VALIDATION", "Agendamento inválido");
  }

  const actor = await requireUser();
  const result = await transitionAppointment(actor, id, "CONFIRMED", {
    overrideCoverage: options.overrideCoverage,
  });

  if (result.ok) {
    revalidateAgenda();
  }

  return result;
}

export async function cancelAppointment(
  id: string,
  reason?: string,
): Promise<ActionResult<{ id: string; status: AppointmentStatus }>> {
  if (!idSchema.safeParse(id).success) {
    return fail("VALIDATION", "Agendamento inválido");
  }

  if (reason !== undefined && z.string().max(500).safeParse(reason).success === false) {
    return fail("VALIDATION", "Motivo muito longo");
  }

  const actor = await requireUser();
  const result = await transitionAppointment(actor, id, "CANCELED", {
    reason,
  });

  if (result.ok) {
    revalidateAgenda();
  }

  return result;
}

export async function completeAppointment(
  id: string,
): Promise<ActionResult<{ id: string; status: AppointmentStatus }>> {
  if (!idSchema.safeParse(id).success) {
    return fail("VALIDATION", "Agendamento inválido");
  }

  const actor = await requireUser();
  const result = await transitionAppointment(actor, id, "COMPLETED");

  if (result.ok) {
    revalidateAgenda();
  }

  return result;
}

export async function markNoShow(
  id: string,
): Promise<ActionResult<{ id: string; status: AppointmentStatus }>> {
  if (!idSchema.safeParse(id).success) {
    return fail("VALIDATION", "Agendamento inválido");
  }

  const actor = await requireUser();
  const result = await transitionAppointment(actor, id, "NO_SHOW");

  if (result.ok) {
    revalidateAgenda();
  }

  return result;
}

export async function createManualAppointment(
  input: ManualAppointmentInput,
): Promise<ActionResult<ManualAppointmentResult>> {
  const actor = await requireUser();
  const result = await createManualAppointmentForActor(actor, input);

  if (result.ok) {
    revalidateAgenda();
  }

  return result;
}

export async function createTimeBlock(
  input: TimeBlockInput,
): Promise<ActionResult<TimeBlockResult>> {
  const actor = await requireUser();
  const result = await createTimeBlockForActor(actor, input);

  if (result.ok) {
    revalidateAgenda();
  }

  return result;
}
