import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/color";

describe("contraste da paleta", () => {
  it("dourado sobre marinho passa AA", () => {
    expect(contrastRatio("#D2A959", "#0C2840")).toBeGreaterThanOrEqual(4.5);
  });

  it("branco sobre verde reprova — proibido na UI", () => {
    expect(contrastRatio("#FFFFFF", "#94C73E")).toBeLessThan(3);
  });

  it("marinho sobre verde passa AA", () => {
    expect(contrastRatio("#0C2840", "#94C73E")).toBeGreaterThanOrEqual(4.5);
  });
});
