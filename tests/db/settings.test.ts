import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  getBusinessHours,
  getSettings,
  hasBookableServices,
  replaceBusinessHours,
  updateSettings,
} from "@/lib/settings";
import { resetDb, sql } from "./helpers";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await sql.end();
});

const validInput = {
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

describe("configurações", () => {
  it("devolve os padrões quando ainda não há linha salva", async () => {
    const settings = await getSettings();

    expect(settings.horizonDays).toBe(30);
    expect(settings.minLeadMinutes).toBe(60);
    expect(settings.slotGridMinutes).toBe(30);
    expect(settings.pendingExpiryHours).toBe(24);
  });

  it("persiste alterações válidas", async () => {
    const result = await updateSettings({
      ...validInput,
      horizonDays: 45,
      minLeadMinutes: 90,
    });

    expect(result.ok).toBe(true);

    const saved = await getSettings();
    expect(saved.horizonDays).toBe(45);
    expect(saved.minLeadMinutes).toBe(90);
  });

  it("recusa dados inválidos sem gravar", async () => {
    const result = await updateSettings({
      ...validInput,
      slotGridMinutes: 20,
    });

    expect(result.ok).toBe(false);

    const saved = await getSettings();
    expect(saved.slotGridMinutes).toBe(30);
  });
});

describe("funcionamento", () => {
  it("aceita duas janelas no mesmo dia e substitui as anteriores", async () => {
    const first = await replaceBusinessHours([
      { weekday: 2, opensAt: "09:00", closesAt: "12:00" },
      { weekday: 2, opensAt: "13:00", closesAt: "19:00" },
    ]);

    expect(first.ok).toBe(true);
    expect(await getBusinessHours()).toHaveLength(2);

    const second = await replaceBusinessHours([
      { weekday: 6, opensAt: "08:00", closesAt: "14:00" },
    ]);

    expect(second.ok).toBe(true);

    const hours = await getBusinessHours();
    expect(hours).toHaveLength(1);
    expect(hours[0].weekday).toBe(6);
  });

  it("recusa fechamento antes da abertura", async () => {
    const result = await replaceBusinessHours([
      { weekday: 2, opensAt: "12:00", closesAt: "09:00" },
    ]);

    expect(result.ok).toBe(false);
    expect(await getBusinessHours()).toHaveLength(0);
  });

  it("recusa sobreposição no mesmo dia", async () => {
    const result = await replaceBusinessHours([
      { weekday: 2, opensAt: "09:00", closesAt: "12:00" },
      { weekday: 2, opensAt: "11:00", closesAt: "19:00" },
    ]);

    expect(result.ok).toBe(false);
  });

  it("recusa lista vazia", async () => {
    const result = await replaceBusinessHours([]);
    expect(result.ok).toBe(false);
  });
});

describe("onboarding", () => {
  it("não há serviço agendável antes do cadastro", async () => {
    expect(await hasBookableServices()).toBe(false);
  });

  it("passa a haver quando um serviço ativo é criado", async () => {
    await sql`
      INSERT INTO services (name, price_cents, duration_min, active)
      VALUES ('Corte', 5000, 30, true)
    `;

    expect(await hasBookableServices()).toBe(true);
  });

  it("serviço inativo não conta", async () => {
    await sql`
      INSERT INTO services (name, price_cents, duration_min, active)
      VALUES ('Corte', 5000, 30, false)
    `;

    expect(await hasBookableServices()).toBe(false);
  });
});
