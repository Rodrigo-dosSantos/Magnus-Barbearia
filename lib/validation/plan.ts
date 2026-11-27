import { z } from "zod";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export const planInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z
    .string()
    .trim()
    .min(2, "Informe o nome do plano")
    .max(80, "Nome muito longo"),
  description: z.string().trim().max(500).optional(),
  priceCents: z.coerce
    .number()
    .int()
    .min(0, "O preço não pode ser negativo")
    .max(1_000_000, "Preço acima do limite"),
  quota: z.coerce
    .number()
    .int()
    .min(1, "A cota mínima é 1 uso")
    .max(20, "A cota máxima é 20 usos"),
  cycleDays: z.coerce
    .number()
    .int()
    .min(1, "O ciclo mínimo é 1 dia")
    .max(365, "O ciclo máximo é 365 dias"),
  serviceIds: z.array(z.string().uuid()).max(50),
});

export type PlanInput = z.infer<typeof planInputSchema>;

export const subscriptionInputSchema = z.object({
  clientId: z.string().uuid("Cliente inválido"),
  planId: z.string().uuid("Plano inválido"),
  startDate: z.string().regex(datePattern, "Data inválida"),
});

export type SubscriptionInput = z.infer<typeof subscriptionInputSchema>;
