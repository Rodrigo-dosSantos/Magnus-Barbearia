import { describe, expect, it } from "vitest";
import { buildBookingMessage, buildWhatsAppUrl } from "@/lib/whatsapp";

describe("mensagem do WhatsApp", () => {
  const message = buildBookingMessage({
    code: "1A2B3C4D",
    serviceName: "Corte + Barba",
    durationMin: 60,
    startsAt: new Date("2026-12-01T13:00:00Z"),
    timezone: "America/Sao_Paulo",
    barberName: "Gabriel Nunes",
    clientName: "João da Silva",
    phoneE164: "+5554999157152",
    plan: { name: "Mensal", used: 1, total: 4 },
  });

  it("cumprimenta o barbeiro pelo primeiro nome", () => {
    expect(message).toContain("Olá, Gabriel!");
  });

  it("inclui código, serviço e duração", () => {
    expect(message).toContain("Código: 1A2B3C4D");
    expect(message).toContain("Serviço: Corte + Barba (60 min)");
  });

  it("formata data e hora no fuso da loja", () => {
    expect(message).toContain("Data: terça-feira, 01/12/2026");
    expect(message).toContain("Horário: 10:00");
  });

  it("inclui cliente, telefone formatado e plano", () => {
    expect(message).toContain("Cliente: João da Silva");
    expect(message).toContain("Telefone: (54) 99915-7152");
    expect(message).toContain("Plano: Mensal (1 de 4 usos)");
  });

  it("omite a linha do plano quando não há plano", () => {
    const withoutPlan = buildBookingMessage({
      code: "X",
      serviceName: "Corte",
      durationMin: 30,
      startsAt: new Date("2026-12-01T13:00:00Z"),
      timezone: "America/Sao_Paulo",
      barberName: "Gabriel Nunes",
      clientName: "João",
      phoneE164: "+5554999157152",
    });

    expect(withoutPlan).not.toContain("Plano:");
  });
});

describe("url do WhatsApp", () => {
  it("usa o número só com dígitos e codifica o texto", () => {
    const text = "Olá, João!\nCorte + Barba & tudo";
    const url = buildWhatsAppUrl("+5554991571521", text);

    expect(url.startsWith("https://api.whatsapp.com/send?phone=5554991571521&text=")).toBe(true);

    const parsed = new URL(url);
    expect(parsed.searchParams.get("phone")).toBe("5554991571521");
    expect(parsed.searchParams.get("phone")).not.toContain("+");
    expect(parsed.searchParams.get("text")).toBe(text);
  });

  it("aceita número formatado", () => {
    const url = buildWhatsAppUrl("+55 (54) 99915-7152", "Oi");
    expect(new URL(url).searchParams.get("phone")).toBe("5554999157152");
  });
});
