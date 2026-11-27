import { z } from "zod";

const timePattern = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

export function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function normalizeTime(value: string): string {
  const [hours, minutes] = value.split(":");
  return `${hours.padStart(2, "0")}:${minutes.padStart(2, "0")}:00`;
}

function isValidTimezone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat("pt-BR", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

export const settingsInputSchema = z.object({
  timezone: z
    .string()
    .min(1, "Informe o fuso horário")
    .refine(isValidTimezone, "Fuso horário inválido"),
  horizonDays: z.coerce
    .number()
    .int()
    .min(1, "O horizonte mínimo é 1 dia")
    .max(90, "O horizonte máximo é 90 dias"),
  minLeadMinutes: z.coerce
    .number()
    .int()
    .min(0, "A antecedência não pode ser negativa")
    .max(1440, "A antecedência máxima é 24 horas"),
  slotGridMinutes: z.coerce
    .number()
    .int()
    .refine(
      (value) => [15, 30, 60].includes(value),
      "A grade deve ser 15, 30 ou 60 minutos",
    ),
  pendingExpiryHours: z.coerce
    .number()
    .int()
    .min(1, "A expiração mínima é 1 hora")
    .max(168, "A expiração máxima é 7 dias"),
  shopWhatsappE164: z
    .string()
    .regex(/^\+[1-9]\d{9,14}$/, "Informe o WhatsApp com DDI e DDD"),
  instagramUrl: z.string().url("Informe uma URL válida").or(z.literal("")),
  addressLine: z
    .string()
    .min(3, "Informe o endereço")
    .max(200, "Endereço muito longo"),
  mapsUrl: z.string().url("Informe uma URL válida").or(z.literal("")),
});

export type SettingsInput = z.infer<typeof settingsInputSchema>;

export const windowSchema = z
  .object({
    weekday: z.coerce
      .number()
      .int()
      .min(0, "Dia da semana inválido")
      .max(6, "Dia da semana inválido"),
    opensAt: z.string().regex(timePattern, "Horário de abertura inválido"),
    closesAt: z.string().regex(timePattern, "Horário de fechamento inválido"),
  })
  .refine(
    (window) => timeToMinutes(window.closesAt) > timeToMinutes(window.opensAt),
    {
      message: "O fechamento precisa ser depois da abertura",
      path: ["closesAt"],
    },
  );

export type WindowInput = z.infer<typeof windowSchema>;

export const windowsSchema = z
  .array(windowSchema)
  .min(1, "Informe ao menos uma janela de funcionamento")
  .superRefine((windows, context) => {
    const indexed = windows.map((window, index) => ({
      index,
      weekday: window.weekday,
      opens: timeToMinutes(window.opensAt),
      closes: timeToMinutes(window.closesAt),
    }));

    indexed.sort((a, b) => a.weekday - b.weekday || a.opens - b.opens);

    for (let position = 1; position < indexed.length; position += 1) {
      const previous = indexed[position - 1];
      const current = indexed[position];

      if (
        current.weekday === previous.weekday &&
        current.opens < previous.closes
      ) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "As janelas do mesmo dia não podem se sobrepor",
          path: [current.index],
        });
      }
    }
  });
