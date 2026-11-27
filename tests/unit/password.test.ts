import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/password";

describe("senhas", () => {
  it("gera hash verificável e recusa senha errada", async () => {
    const hash = await hashPassword("senha-segura-123");

    expect(hash).not.toContain("senha-segura-123");
    await expect(verifyPassword("senha-segura-123", hash)).resolves.toBe(true);
    await expect(verifyPassword("outra-senha", hash)).resolves.toBe(false);
  });
});
