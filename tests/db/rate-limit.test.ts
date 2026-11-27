import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit } from "@/lib/rate-limit";
import { resetDb, sql } from "./helpers";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await sql.end();
});

describe("rate limit", () => {
  it("permite 5 tentativas e bloqueia a sexta na mesma janela", async () => {
    const key = "login:127.0.0.1:teste@exemplo.com";

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await expect(checkRateLimit(key, 5, 900)).resolves.toBe(true);
    }

    await expect(checkRateLimit(key, 5, 900)).resolves.toBe(false);
  });

  it("reinicia o contador depois da janela", async () => {
    const key = "login:127.0.0.1:expira@exemplo.com";

    await expect(checkRateLimit(key, 1, 60)).resolves.toBe(true);
    await expect(checkRateLimit(key, 1, 60)).resolves.toBe(false);

    await sql`UPDATE rate_limits SET window_start = now() - interval '2 hours' WHERE key = ${key}`;

    await expect(checkRateLimit(key, 1, 60)).resolves.toBe(true);
  });
});
