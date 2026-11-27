import { describe, expect, it } from "vitest";
import { getAvailableSlots, overlaps } from "@/lib/scheduling/slots";
import type { Busy, RuleSettings, Window } from "@/lib/scheduling/types";

const settings: RuleSettings = {
  timezone: "America/Sao_Paulo",
  slotGridMinutes: 30,
  minLeadMinutes: 60,
  horizonDays: 30,
};

// 2026-12-01 é terça-feira. 11:00Z = 08:00 em São Paulo.
const now = new Date("2026-12-01T11:00:00Z");

const tuesdayMorning: Window[] = [
  { weekday: 2, opensAt: "09:00", closesAt: "12:00" },
];

function slots(
  input: Partial<{
    windows: Window[];
    busy: Busy[];
    duration: number;
    date: string;
    nowDate: Date;
    ruleSettings: RuleSettings;
  }> = {},
) {
  return getAvailableSlots({
    windows: input.windows ?? tuesdayMorning,
    busy: input.busy ?? [],
    serviceDurationMin: input.duration ?? 30,
    date: input.date ?? "2026-12-01",
    now: input.nowDate ?? now,
    settings: input.ruleSettings ?? settings,
  });
}

function localStart(slot: { start: string }): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(slot.start));
}

describe("motor de horários", () => {
  it("gera a grade de 30 minutos dentro da janela", () => {
    const result = slots();

    expect(result).toHaveLength(6);
    expect(localStart(result[0])).toBe("09:00");
    expect(localStart(result[5])).toBe("11:30");
    expect(result[0].start).toBe("2026-12-01T12:00:00.000Z");
  });

  it("respeita serviço de 45 minutos e não passa do fechamento", () => {
    const result = slots({ duration: 45 });

    expect(localStart(result[result.length - 1])).toBe("11:00");
    expect(result).toHaveLength(5);
  });

  it("respeita a pausa de almoço", () => {
    const windows: Window[] = [
      { weekday: 2, opensAt: "09:00", closesAt: "12:00" },
      { weekday: 2, opensAt: "13:00", closesAt: "19:00" },
    ];

    const result = slots({ windows, duration: 60 });
    const starts = result.map(localStart);

    expect(starts).not.toContain("12:00");
    expect(starts).not.toContain("12:30");
    expect(starts[0]).toBe("09:00");
    expect(starts[starts.length - 1]).toBe("18:00");
  });

  it("remove horários que colidem com bloqueio", () => {
    const result = slots({
      busy: [
        {
          start: new Date("2026-12-01T13:00:00Z"),
          end: new Date("2026-12-01T13:30:00Z"),
        },
      ],
    });

    const starts = result.map(localStart);
    expect(starts).not.toContain("10:00");
    expect(starts).toContain("09:30");
    expect(starts).toContain("10:30");
  });

  it("aplica a antecedência mínima de 60 minutos", () => {
    const result = slots({ nowDate: new Date("2026-12-01T11:45:00Z") });

    expect(localStart(result[0])).toBe("10:00");
  });

  it("devolve vazio para data além do horizonte de 30 dias", () => {
    const result = slots({
      date: "2027-01-01",
      windows: [{ weekday: 5, opensAt: "09:00", closesAt: "12:00" }],
    });

    expect(result).toHaveLength(0);
  });

  it("devolve vazio para data no passado", () => {
    const result = slots({ date: "2026-11-30", windows: [{ weekday: 1, opensAt: "09:00", closesAt: "12:00" }] });

    expect(result).toHaveLength(0);
  });

  it("libera horário adjacente a um agendamento existente", () => {
    const result = slots({
      busy: [
        {
          start: new Date("2026-12-01T12:00:00Z"),
          end: new Date("2026-12-01T13:00:00Z"),
        },
      ],
    });

    const starts = result.map(localStart);
    expect(starts).not.toContain("09:30");
    expect(starts).toContain("10:00");
  });

  it("devolve vazio quando a duração não cabe na janela", () => {
    expect(slots({ duration: 240 })).toHaveLength(0);
  });

  it("ignora janelas de outro dia da semana", () => {
    const result = slots({
      windows: [{ weekday: 3, opensAt: "09:00", closesAt: "12:00" }],
    });

    expect(result).toHaveLength(0);
  });

  it("não depende do fuso do servidor", () => {
    const previous = process.env.TZ;
    process.env.TZ = "UTC";

    try {
      expect(slots()[0].start).toBe("2026-12-01T12:00:00.000Z");
    } finally {
      process.env.TZ = previous;
    }
  });
});

describe("sobreposição de intervalos", () => {
  const interval = (start: string, end: string) => ({
    start: new Date(start),
    end: new Date(end),
  });

  it("não considera intervalos adjacentes como sobrepostos", () => {
    expect(
      overlaps(
        interval("2026-12-01T12:00:00Z", "2026-12-01T13:00:00Z"),
        interval("2026-12-01T13:00:00Z", "2026-12-01T14:00:00Z"),
      ),
    ).toBe(false);
  });

  it("detecta sobreposição parcial", () => {
    expect(
      overlaps(
        interval("2026-12-01T12:00:00Z", "2026-12-01T13:00:00Z"),
        interval("2026-12-01T12:30:00Z", "2026-12-01T13:30:00Z"),
      ),
    ).toBe(true);
  });
});
