import { z } from "zod";
import { timeToMinutes } from "@/lib/validation/settings";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export const manualAppointmentSchema = z.object({
  barberId: z.string().uuid("Barbeiro inválido"),
  serviceId: z.string().uuid("Serviço inválido"),
  date: z.string().regex(datePattern, "Data inválida"),
  time: z.string().regex(timePattern, "Horário inválido"),
  clientName: z
    .string()
    .trim()
    .min(2, "Informe o nome do cliente")
    .max(80, "Nome muito longo"),
  clientPhone: z
    .string()
    .min(8, "Telefone inválido")
    .max(20, "Telefone inválido"),
  notes: z.string().trim().max(500).optional(),
});

export type ManualAppointmentInput = z.infer<typeof manualAppointmentSchema>;

export const timeBlockSchema = z
  .object({
    barberId: z.string().uuid("Barbeiro inválido"),
    date: z.string().regex(datePattern, "Data inválida"),
    startsAt: z.string().regex(timePattern, "Horário inicial inválido"),
    endsAt: z.string().regex(timePattern, "Horário final inválido"),
    reason: z
      .string()
      .trim()
      .min(2, "Informe o motivo")
      .max(120, "Motivo muito longo"),
  })
  .refine(
    (input) => timeToMinutes(input.endsAt) > timeToMinutes(input.startsAt),
    {
      message: "O fim do bloqueio precisa ser depois do início",
      path: ["endsAt"],
    },
  );

export type TimeBlockInput = z.infer<typeof timeBlockSchema>;
