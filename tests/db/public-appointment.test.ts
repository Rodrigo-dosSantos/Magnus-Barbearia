import { addMinutes } from "date-fns";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { getAppointmentByToken } from "@/lib/queries/public-appointment";
import { resetDb, seedBarberAndService, sql } from "./helpers";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await sql.end();
});

async function insertWithToken(token: string, status = "PENDING") {
  const { barberId, serviceId, clientId } = await seedBarberAndService();
  const startsAt = new Date("2026-12-01T13:00:00Z");

  await sql`
    INSERT INTO appointments
      (client_id, barber_id, service_id, starts_at, ends_at, status, source, token, expires_at)
    VALUES (
      ${clientId}, ${barberId}, ${serviceId},
      ${startsAt.toISOString()},
      ${addMinutes(startsAt, 30).toISOString()},
      ${status}, 'PUBLIC', ${token},
      ${new Date(Date.now() + 60 * 60 * 1000).toISOString()}
    )
  `;
}

describe("consulta pública por token", () => {
  it("devolve os dados do agendamento válido", async () => {
    await insertWithToken("token-valido-123");

    const appointment = await getAppointmentByToken("token-valido-123");

    expect(appointment).not.toBeNull();
    expect(appointment?.serviceName).toBe("Corte");
    expect(appointment?.barberName).toContain("gabriel");
    expect(appointment?.clientName).toBe("Cliente Teste");
    expect(appointment?.clientPhone).toMatch(/^\+55/);
    expect(appointment?.durationMin).toBe(30);
  });

  it("devolve null para token inexistente", async () => {
    expect(await getAppointmentByToken("nao-existe")).toBeNull();
  });

  it("devolve o agendamento mesmo quando expirado", async () => {
    await insertWithToken("token-expirado", "EXPIRED");

    const appointment = await getAppointmentByToken("token-expirado");
    expect(appointment?.status).toBe("EXPIRED");
  });
});
