"use server";

import {
  createManualAppointment,
  createTimeBlock,
} from "@/lib/actions/appointments";

export type AgendaFormState = {
  error?: string;
  success?: string;
};

export async function manualFormAction(
  _previous: AgendaFormState,
  formData: FormData,
): Promise<AgendaFormState> {
  const notes = String(formData.get("notes") ?? "").trim();

  const result = await createManualAppointment({
    barberId: String(formData.get("barberId") ?? ""),
    serviceId: String(formData.get("serviceId") ?? ""),
    date: String(formData.get("date") ?? ""),
    time: String(formData.get("time") ?? ""),
    clientName: String(formData.get("clientName") ?? ""),
    clientPhone: String(formData.get("clientPhone") ?? ""),
    notes: notes || undefined,
  });

  if (!result.ok) {
    return { error: result.message };
  }

  return { success: "Agendamento criado e confirmado." };
}

export async function blockFormAction(
  _previous: AgendaFormState,
  formData: FormData,
): Promise<AgendaFormState> {
  const result = await createTimeBlock({
    barberId: String(formData.get("barberId") ?? ""),
    date: String(formData.get("date") ?? ""),
    startsAt: String(formData.get("startsAt") ?? ""),
    endsAt: String(formData.get("endsAt") ?? ""),
    reason: String(formData.get("reason") ?? ""),
  });

  if (!result.ok) {
    return { error: result.message };
  }

  return { success: "Horário bloqueado." };
}
