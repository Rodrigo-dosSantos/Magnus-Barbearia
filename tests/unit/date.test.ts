import { describe, expect, it } from "vitest";
import { dateOnlySchema, isRealDate } from "@/lib/validation/date";

describe("data de calendário", () => {
  it("aceita uma data real", () => {
    expect(isRealDate("2026-12-01")).toBe(true);
    expect(dateOnlySchema.safeParse("2026-12-01").success).toBe(true);
  });

  it("rejeita 31 de fevereiro", () => {
    expect(isRealDate("2026-02-31")).toBe(false);
    expect(dateOnlySchema.safeParse("2026-02-31").success).toBe(false);
  });

  it("rejeita mês e formato inválidos", () => {
    expect(isRealDate("2026-13-01")).toBe(false);
    expect(isRealDate("01/12/2026")).toBe(false);
  });
});
