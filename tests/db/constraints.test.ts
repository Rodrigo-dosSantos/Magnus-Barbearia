import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  insertAppointment,
  resetDb,
  seedBarberAndService,
  sql,
} from "./helpers";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await sql.end();
});

describe("integridade da agenda", () => {
  it("recusa dois CONFIRMED sobrepostos no mesmo barbeiro", async () => {
    const { barberId, clientId, serviceId } = await seedBarberAndService();

    await insertAppointment({
      barberId,
      clientId,
      serviceId,
      startsAt: "2026-12-01T13:00:00Z",
      endsAt: "2026-12-01T14:00:00Z",
      status: "CONFIRMED",
    });

    await expect(
      insertAppointment({
        barberId,
        clientId,
        serviceId,
        startsAt: "2026-12-01T13:30:00Z",
        endsAt: "2026-12-01T14:30:00Z",
        status: "CONFIRMED",
      }),
    ).rejects.toMatchObject({ code: "23P01" });
  });

  it("recusa PENDING sobreposto a CONFIRMED no mesmo barbeiro", async () => {
    const { barberId, clientId, serviceId } = await seedBarberAndService();

    await insertAppointment({
      barberId,
      clientId,
      serviceId,
      startsAt: "2026-12-01T13:00:00Z",
      endsAt: "2026-12-01T14:00:00Z",
      status: "CONFIRMED",
    });

    await expect(
      insertAppointment({
        barberId,
        clientId,
        serviceId,
        startsAt: "2026-12-01T13:45:00Z",
        endsAt: "2026-12-01T14:15:00Z",
        status: "PENDING",
      }),
    ).rejects.toMatchObject({ code: "23P01" });
  });

  it("permite o mesmo horário em barbeiros diferentes", async () => {
    const first = await seedBarberAndService("gabriel");
    const second = await seedBarberAndService("diego");

    await insertAppointment({
      barberId: first.barberId,
      clientId: first.clientId,
      serviceId: first.serviceId,
      startsAt: "2026-12-01T13:00:00Z",
      endsAt: "2026-12-01T14:00:00Z",
      status: "CONFIRMED",
    });
    await insertAppointment({
      barberId: second.barberId,
      clientId: second.clientId,
      serviceId: second.serviceId,
      startsAt: "2026-12-01T13:00:00Z",
      endsAt: "2026-12-01T14:00:00Z",
      status: "CONFIRMED",
    });

    const [{ count }] = await sql`SELECT count(*)::int AS count FROM appointments`;
    expect(count).toBe(2);
  });

  it("libera o horário quando o agendamento é CANCELED", async () => {
    const { barberId, clientId, serviceId } = await seedBarberAndService();

    await insertAppointment({
      barberId,
      clientId,
      serviceId,
      startsAt: "2026-12-01T13:00:00Z",
      endsAt: "2026-12-01T14:00:00Z",
      status: "CANCELED",
    });

    await expect(
      insertAppointment({
        barberId,
        clientId,
        serviceId,
        startsAt: "2026-12-01T13:00:00Z",
        endsAt: "2026-12-01T14:00:00Z",
        status: "CONFIRMED",
      }),
    ).resolves.toHaveProperty("id");
  });

  it("exige telefone único de cliente", async () => {
    const { clientId } = await seedBarberAndService();
    const [client] = await sql`SELECT phone_e164 FROM clients WHERE id = ${clientId}`;

    await expect(
      sql`INSERT INTO clients (name, phone_e164) VALUES ('Outro', ${client.phone_e164})`,
    ).rejects.toMatchObject({ code: "23505" });
  });
});
