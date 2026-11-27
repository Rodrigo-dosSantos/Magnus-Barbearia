import { z } from "zod";

export const publicBookingSchema = z.object({
  serviceId: z.string().uuid("Serviço inválido"),
  barberId: z.string().uuid("Barbeiro inválido"),
  startsAt: z
    .string()
    .datetime({ offset: true, message: "Horário inválido" }),
  name: z
    .string()
    .trim()
    .min(2, "Informe seu nome completo")
    .max(80, "Nome muito longo"),
  phone: z.string().min(8, "Telefone inválido").max(20, "Telefone inválido"),
});

export type PublicBookingInput = z.infer<typeof publicBookingSchema>;
