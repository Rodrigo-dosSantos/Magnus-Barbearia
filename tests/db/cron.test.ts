import { addMinutes } from "date-fns";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { expireAllStalePending } from "@/lib/booking/sweep";
import { resetDb, seedBarberAndService, sql } from "./helpers";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await sql.end();
});

async function insertPending(
  seeded: { barberId: string; clientId: string; serviceId: string },
  options: { token: string; expiresAt: Date; offsetHours?: number },
) {
  const startsAt = new Date(
    Date.now() + 86_400_000 + (options.offsetHours ?? 0) * 3_600_000,
  );

  await sql`
    INSERT INTO appointments
      (client_id, barber_id, service_id, starts_at, ends_at, status, source, token, expires_at)
    VALUES (
      ${seeded.clientId}, ${seeded.barberId}, ${seeded.serviceId},
      ${startsAt.toISOString()}, ${addMinutes(startsAt, 30).toISOString()},
      'PENDING', 'PUBLIC', ${options.token}, ${options.expiresAt.toISOString()}
    )
  `;
}

describe("varredura global de pendentes", () => {
  it("expira só os vencidos e mantém os válidos", async () => {
    const seeded = await seedBarberAndService();

    await insertPending(seeded, {
      token: "vencido",
      expiresAt: new Date(Date.now() - 60_000),
    });
    await insertPending(seeded, {
      token: "valido",
      expiresAt: new Date(Date.now() + 3_600_000),
      offsetHours: 1,
    });

    const expired = await expireAllStalePending();

    expect(expired).toBe(1);

    const rows = await sql`
      SELECT token, status FROM appointments ORDER BY token
    `;

    expect(rows.find((row) => row.token === "vencido")?.status).toBe("EXPIRED");
    expect(rows.find((row) => row.token === "valido")?.status).toBe("PENDING");
  });
});
