import { describe, expect, it } from "vitest";
import { groupServicesByKind } from "@/lib/site";

const services = [
  { name: "Corte + Barba", kind: "COMBO" as const },
  { name: "Corte", kind: "INDIVIDUAL" as const },
  { name: "Barba", kind: "INDIVIDUAL" as const },
];

describe("agrupamento de serviços", () => {
  it("agrupa Individual antes de Combo e ordena por nome", () => {
    const groups = groupServicesByKind(services);

    expect(groups.map((group) => group.label)).toEqual([
      "Individual",
      "Combo",
    ]);
    expect(groups[0].items.map((item) => item.name)).toEqual([
      "Barba",
      "Corte",
    ]);
    expect(groups[1].items.map((item) => item.name)).toEqual([
      "Corte + Barba",
    ]);
  });

  it("omite grupo vazio", () => {
    const groups = groupServicesByKind([
      { name: "Corte + Barba", kind: "COMBO" as const },
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0].kind).toBe("COMBO");
  });

  it("ordena respeitando acentos do português", () => {
    const groups = groupServicesByKind([
      { name: "Zé", kind: "INDIVIDUAL" as const },
      { name: "Ávila", kind: "INDIVIDUAL" as const },
    ]);

    expect(groups[0].items.map((item) => item.name)).toEqual([
      "Ávila",
      "Zé",
    ]);
  });
});
