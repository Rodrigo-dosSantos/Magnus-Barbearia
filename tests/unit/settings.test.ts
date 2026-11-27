import { describe, expect, it } from "vitest";
import {
  settingsInputSchema,
  windowsSchema,
} from "@/lib/validation/settings";

const validSettings = {
  timezone: "America/Sao_Paulo",
  horizonDays: 30,
  minLeadMinutes: 60,
  slotGridMinutes: 30,
  pendingExpiryHours: 24,
  shopWhatsappE164: "+5554991571521",
  instagramUrl: "https://www.instagram.com/magnus._barbearia/",
  addressLine: "Rua do Canto, 251 — Cidade Nova, Caxias do Sul-RS",
  mapsUrl: "",
};

describe("validação de configurações", () => {
  it("aceita os padrões 30/60/30/24", () => {
    expect(settingsInputSchema.safeParse(validSettings).success).toBe(true);
  });

  it("rejeita horizonte fora de 1–90 dias", () => {
    expect(
      settingsInputSchema.safeParse({ ...validSettings, horizonDays: 0 }).success,
    ).toBe(false);
    expect(
      settingsInputSchema.safeParse({ ...validSettings, horizonDays: 91 })
        .success,
    ).toBe(false);
  });

  it("rejeita antecedência negativa", () => {
    expect(
      settingsInputSchema.safeParse({ ...validSettings, minLeadMinutes: -1 })
        .success,
    ).toBe(false);
  });

  it("rejeita grade diferente de 15, 30 ou 60", () => {
    expect(
      settingsInputSchema.safeParse({ ...validSettings, slotGridMinutes: 20 })
        .success,
    ).toBe(false);
  });

  it("rejeita expiração menor que 1 hora", () => {
    expect(
      settingsInputSchema.safeParse({ ...validSettings, pendingExpiryHours: 0 })
        .success,
    ).toBe(false);
  });

  it("rejeita URL de Instagram não http(s)", () => {
    expect(
      settingsInputSchema.safeParse({
        ...validSettings,
        instagramUrl: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });

  it("rejeita WhatsApp inválido", () => {
    expect(
      settingsInputSchema.safeParse({
        ...validSettings,
        shopWhatsappE164: "123",
      }).success,
    ).toBe(false);
  });
});

describe("validação de funcionamento", () => {
  it("rejeita janela com fechamento antes da abertura", () => {
    expect(
      windowsSchema.safeParse([
        { weekday: 2, opensAt: "12:00", closesAt: "09:00" },
      ]).success,
    ).toBe(false);
  });

  it("rejeita sobreposição no mesmo dia", () => {
    expect(
      windowsSchema.safeParse([
        { weekday: 2, opensAt: "09:00", closesAt: "12:00" },
        { weekday: 2, opensAt: "11:00", closesAt: "19:00" },
      ]).success,
    ).toBe(false);
  });

  it("rejeita lista vazia", () => {
    expect(windowsSchema.safeParse([]).success).toBe(false);
  });

  it("aceita duas janelas no mesmo dia (almoço)", () => {
    expect(
      windowsSchema.safeParse([
        { weekday: 2, opensAt: "09:00", closesAt: "12:00" },
        { weekday: 2, opensAt: "13:00", closesAt: "19:00" },
      ]).success,
    ).toBe(true);
  });

  it("aceita janelas adjacentes", () => {
    expect(
      windowsSchema.safeParse([
        { weekday: 3, opensAt: "09:00", closesAt: "12:00" },
        { weekday: 3, opensAt: "12:00", closesAt: "18:00" },
      ]).success,
    ).toBe(true);
  });
});
