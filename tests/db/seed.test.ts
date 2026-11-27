import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { verifyPassword } from "@/lib/password";
import { seedCore } from "@/lib/seed";
import { resetDb, sql } from "./helpers";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await sql.end();
});

describe("seed idempotente", () => {
  it("cria o dono na primeira execução e preserva a senha na segunda", async () => {
    const email = "dono-seed@magnus.local";

    const first = await seedCore({
      email,
      password: "primeira-senha-123",
      shopWhatsapp: "+5554991571521",
    });
    expect(first.created).toBe(true);

    const [before] = await sql`
      SELECT password_hash FROM users WHERE email = ${email}
    `;

    const second = await seedCore({
      email,
      password: "segunda-senha-999",
      shopWhatsapp: "+5554991571521",
    });
    expect(second.created).toBe(false);

    const [after] = await sql`
      SELECT password_hash FROM users WHERE email = ${email}
    `;

    expect(after.password_hash).toBe(before.password_hash);
    await expect(
      verifyPassword("primeira-senha-123", after.password_hash as string),
    ).resolves.toBe(true);
    await expect(
      verifyPassword("segunda-senha-999", after.password_hash as string),
    ).resolves.toBe(false);
  });

  it("não duplica funcionamento nem configurações", async () => {
    const email = "dono-seed-2@magnus.local";

    await seedCore({ email, password: "senha-forte-123" });
    await seedCore({ email, password: "outra-senha-123" });

    const [{ count: settingsCount }] = await sql`
      SELECT count(*)::int AS count FROM settings
    `;
    const [{ count: hoursCount }] = await sql`
      SELECT count(*)::int AS count FROM business_hours
    `;
    const [{ count: barberCount }] = await sql`
      SELECT count(*)::int AS count FROM barbers
    `;

    expect(settingsCount).toBe(1);
    expect(hoursCount).toBe(10);
    expect(barberCount).toBe(1);
  });
});
