import { describe, expect, it } from "vitest";
import { publicBookingSchema } from "@/lib/validation/booking";

const valid = {
  serviceId: "1f6f2a54-5c1c-4b4f-9b5a-9f1f0f6a2b11",
  barberId: "2f6f2a54-5c1c-4b4f-9b5a-9f1f0f6a2b22",
  startsAt: "2026-12-01T13:00:00.000Z",
  name: "João Silva",
  phone: "+5554999157152",
};

describe("validação da reserva pública", () => {
  it("aceita uma reserva completa", () => {
    expect(publicBookingSchema.safeParse(valid).success).toBe(true);
  });

  it("rejeita id de serviço inválido", () => {
    expect(
      publicBookingSchema.safeParse({ ...valid, serviceId: "abc" }).success,
    ).toBe(false);
  });

  it("rejeita data inválida", () => {
    expect(
      publicBookingSchema.safeParse({ ...valid, startsAt: "amanhã" }).success,
    ).toBe(false);
  });

  it("rejeita nome curto", () => {
    expect(publicBookingSchema.safeParse({ ...valid, name: "J" }).success).toBe(
      false,
    );
  });

  it("rejeita telefone curto", () => {
    expect(
      publicBookingSchema.safeParse({ ...valid, phone: "1234" }).success,
    ).toBe(false);
  });
});
