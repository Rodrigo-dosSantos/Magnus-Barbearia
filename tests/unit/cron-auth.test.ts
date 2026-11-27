import { describe, expect, it } from "vitest";
import { isAuthorizedCron } from "@/lib/cron";

describe("autorização do cron", () => {
  it("recusa quando não há segredo configurado", () => {
    expect(isAuthorizedCron("Bearer abc", undefined)).toBe(false);
  });

  it("recusa segredo ausente ou errado", () => {
    expect(isAuthorizedCron(null, "abc")).toBe(false);
    expect(isAuthorizedCron("Bearer errado", "abc")).toBe(false);
  });

  it("aceita o bearer correto", () => {
    expect(isAuthorizedCron("Bearer abc", "abc")).toBe(true);
  });
});
