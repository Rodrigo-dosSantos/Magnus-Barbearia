import { describe, expect, it } from "vitest";
import {
  barberCreateSchema,
  serviceInputSchema,
} from "@/lib/validation/catalog";

const validService = {
  name: "Corte",
  description: "Corte na tesoura",
  priceCents: 4500,
  durationMin: 30,
  kind: "INDIVIDUAL" as const,
  planUsageCost: 1,
};

describe("validação de serviço", () => {
  it("aceita serviço válido", () => {
    expect(serviceInputSchema.safeParse(validService).success).toBe(true);
  });

  it("rejeita duração 0 ou acima de 240", () => {
    expect(
      serviceInputSchema.safeParse({ ...validService, durationMin: 0 }).success,
    ).toBe(false);
    expect(
      serviceInputSchema.safeParse({ ...validService, durationMin: 241 })
        .success,
    ).toBe(false);
  });

  it("rejeita duração que não é múltipla de 5", () => {
    expect(
      serviceInputSchema.safeParse({ ...validService, durationMin: 33 })
        .success,
    ).toBe(false);
  });

  it("rejeita preço negativo", () => {
    expect(
      serviceInputSchema.safeParse({ ...validService, priceCents: -1 })
        .success,
    ).toBe(false);
  });

  it("exige custo de plano entre 1 e 5", () => {
    expect(
      serviceInputSchema.safeParse({ ...validService, planUsageCost: 0 })
        .success,
    ).toBe(false);
    expect(
      serviceInputSchema.safeParse({ ...validService, planUsageCost: 6 })
        .success,
    ).toBe(false);
  });
});

describe("validação de barbeiro", () => {
  const validBarber = {
    name: "Diego",
    whatsapp: "(54) 99915-7152",
    email: "diego@magnus.local",
    tempPassword: "senha-temporaria",
  };

  it("aceita barbeiro válido", () => {
    expect(barberCreateSchema.safeParse(validBarber).success).toBe(true);
  });

  it("rejeita e-mail inválido", () => {
    expect(
      barberCreateSchema.safeParse({ ...validBarber, email: "diego" }).success,
    ).toBe(false);
  });

  it("rejeita senha temporária curta", () => {
    expect(
      barberCreateSchema.safeParse({ ...validBarber, tempPassword: "123" })
        .success,
    ).toBe(false);
  });
});
