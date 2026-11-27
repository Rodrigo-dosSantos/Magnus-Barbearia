import { describe, expect, it } from "vitest";
import { projectPlanUsage } from "@/lib/plans/display";

describe("uso projetado do plano", () => {
  it("projeta o uso de um pendente ainda não consumido", () => {
    expect(
      projectPlanUsage({ used: 0, total: 4, cost: 1, consumed: false }),
    ).toBe(1);
  });

  it("não soma de novo um uso já consumido", () => {
    expect(
      projectPlanUsage({ used: 1, total: 4, cost: 1, consumed: true }),
    ).toBe(1);
  });

  it("não passa da cota", () => {
    expect(
      projectPlanUsage({ used: 4, total: 4, cost: 2, consumed: false }),
    ).toBe(4);
  });
});
