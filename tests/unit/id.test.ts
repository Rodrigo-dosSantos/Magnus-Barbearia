import { describe, expect, it } from "vitest";
import { idSchema } from "@/lib/validation/id";

describe("id uuid", () => {
  it("aceita uuid v4", () => {
    expect(
      idSchema.safeParse("2f6f2a54-5c1c-4b4f-9b5a-9f1f0f6a2b22").success,
    ).toBe(true);
  });

  it("rejeita texto livre", () => {
    expect(idSchema.safeParse("nao-e-uuid").success).toBe(false);
  });
});
