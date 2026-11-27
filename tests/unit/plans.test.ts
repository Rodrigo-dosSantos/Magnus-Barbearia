import { describe, expect, it } from "vitest";
import { computeQuota } from "@/lib/plans/quota";

describe("matemática da cota", () => {
  it("desconta o usado e os pendentes cobertos", () => {
    const result = computeQuota({
      quotaTotal: 4,
      usedCount: 1,
      pendingCoveredUses: 2,
      usageCost: 1,
    });

    expect(result.remainingUses).toBe(1);
    expect(result.available).toBe(true);
  });

  it("bloqueia quando a cota acabou", () => {
    const result = computeQuota({
      quotaTotal: 4,
      usedCount: 4,
      pendingCoveredUses: 0,
      usageCost: 1,
    });

    expect(result.remainingUses).toBe(0);
    expect(result.available).toBe(false);
  });

  it("respeita o custo em usos do serviço", () => {
    const result = computeQuota({
      quotaTotal: 4,
      usedCount: 0,
      pendingCoveredUses: 3,
      usageCost: 2,
    });

    expect(result.remainingUses).toBe(1);
    expect(result.available).toBe(false);
  });

  it("nunca devolve restante negativo", () => {
    const result = computeQuota({
      quotaTotal: 4,
      usedCount: 5,
      pendingCoveredUses: 2,
      usageCost: 1,
    });

    expect(result.remainingUses).toBe(0);
  });
});
