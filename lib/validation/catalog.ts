import { z } from "zod";

export const serviceInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z
    .string()
    .trim()
    .min(2, "Informe o nome do serviço")
    .max(80, "Nome muito longo"),
  description: z.string().trim().max(500, "Descrição muito longa").optional(),
  priceCents: z.coerce
    .number()
    .int()
    .min(0, "O preço não pode ser negativo")
    .max(1_000_000, "Preço acima do limite"),
  durationMin: z.coerce
    .number()
    .int()
    .min(5, "A duração mínima é 5 minutos")
    .max(240, "A duração máxima é 240 minutos")
    .refine(
      (value) => value % 5 === 0,
      "A duração deve ser múltipla de 5 minutos",
    ),
  kind: z.enum(["INDIVIDUAL", "COMBO"]),
  planUsageCost: z.coerce
    .number()
    .int()
    .min(1, "O custo mínimo no plano é 1 uso")
    .max(5, "O custo máximo no plano é 5 usos"),
  displayOrder: z.coerce.number().int().min(0).max(999).optional(),
});

export type ServiceInput = z.infer<typeof serviceInputSchema>;

export const barberCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe o nome do barbeiro")
    .max(80, "Nome muito longo"),
  whatsapp: z.string().min(8, "WhatsApp inválido").max(20),
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  tempPassword: z
    .string()
    .min(10, "A senha temporária precisa ter 10 caracteres"),
  bio: z.string().trim().max(500).optional(),
  photoUrl: z.string().trim().url("URL inválida").or(z.literal("")).optional(),
});

export type BarberCreateInput = z.infer<typeof barberCreateSchema>;

export const barberUpdateSchema = z.object({
  id: z.string().uuid("Barbeiro inválido"),
  name: z.string().trim().min(2, "Informe o nome").max(80),
  whatsapp: z.string().min(8, "WhatsApp inválido").max(20),
  bio: z.string().trim().max(500).optional(),
  photoUrl: z.string().trim().url("URL inválida").or(z.literal("")).optional(),
});

export type BarberUpdateInput = z.infer<typeof barberUpdateSchema>;

export const resetPasswordSchema = z.object({
  tempPassword: z
    .string()
    .min(10, "A senha temporária precisa ter 10 caracteres"),
});

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
