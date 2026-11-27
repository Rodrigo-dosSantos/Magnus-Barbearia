import { addMinutes, addDays } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createPublicBookingCore as createPublicBooking } from "@/lib/booking/create";
import { getAvailabilityForDate } from "@/lib/queries/availability";
import { resetDb, seedBarberAndService, sql } from "./helpers";

const TZ = "America/Sao_Paulo";
const IP = "203.0.113.10";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await sql.end();
});

function futureDate(days = 2): string {
  return formatInTimeZone(addDays(new Date(), days), TZ, "yyyy-MM-dd");
}

function at(date: string, time: string): Date {
  return fromZonedTime(`${date}T${time}:00`, TZ);
}

async function seedAvailability(days = 2) {
  const date = futureDate(days);
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();

  await sql`INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING`;
  await sql`
    INSERT INTO business_hours (weekday, opens_at, closes_at)
    VALUES (${weekday}, '09:00', '19:00')
  `;

  const seeded = await seedBarberAndService();
  return { ...seeded, date, weekday };
}

function bookingInput(input: {
  serviceId: string;
  barberId: string;
  startsAt: Date;
  name?: string;
  phone?: string;
}) {
  return {
    serviceId: input.serviceId,
    barberId: input.barberId,
    startsAt: input.startsAt.toISOString(),
    name: input.name ?? "Cliente Teste",
    phone: input.phone ?? "+5554999157152",
  };
}

function distinctPhone(index: number): string {
  return `+55549${String(99157000 + index)}`;
}

describe("reserva pública", () => {
  it("cria PENDING público com token e expiração de 24h", async () => {
    const { date, serviceId, barberId } = await seedAvailability();

    const result = await createPublicBooking(
      bookingInput({ serviceId, barberId, startsAt: at(date, "10:00") }),
      { ip: IP },
    );

    expect(result.ok).toBe(true);

    const [row] = await sql`
      SELECT status, source, token, expires_at
      FROM appointments
    `;

    expect(row.status).toBe("PENDING");
    expect(row.source).toBe("PUBLIC");
    expect((row.token as string).length).toBeGreaterThanOrEqual(20);

    const expiresInMinutes =
      (new Date(row.expires_at as string).getTime() - Date.now()) / 60000;
    expect(expiresInMinutes).toBeGreaterThan(23 * 60);
    expect(expiresInMinutes).toBeLessThanOrEqual(24 * 60);
  });

  it("recusa serviço inativo", async () => {
    const { date, serviceId, barberId } = await seedAvailability();
    await sql`UPDATE services SET active = false`;

    const result = await createPublicBooking(
      bookingInput({ serviceId, barberId, startsAt: at(date, "10:00") }),
      { ip: IP },
    );

    expect(result).toMatchObject({ ok: false, code: "SERVICE_UNAVAILABLE" });
  });

  it("recusa barbeiro inativo", async () => {
    const { date, serviceId, barberId } = await seedAvailability();
    await sql`UPDATE barbers SET active = false`;

    const result = await createPublicBooking(
      bookingInput({ serviceId, barberId, startsAt: at(date, "10:00") }),
      { ip: IP },
    );

    expect(result).toMatchObject({ ok: false, code: "BARBER_UNAVAILABLE" });
  });

  it("recusa horário fora da grade", async () => {
    const { date, serviceId, barberId } = await seedAvailability();

    const result = await createPublicBooking(
      bookingInput({ serviceId, barberId, startsAt: at(date, "10:07") }),
      { ip: IP },
    );

    expect(result).toMatchObject({ ok: false, code: "SLOT_TAKEN" });
  });

  it("recusa horário com menos de 60 minutos de antecedência", async () => {
    const today = formatInTimeZone(new Date(), TZ, "yyyy-MM-dd");
    const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();

    await sql`INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING`;
    await sql`
      INSERT INTO business_hours (weekday, opens_at, closes_at)
      VALUES (${weekday}, '00:00', '23:59')
    `;

    const { serviceId, barberId } = await seedBarberAndService();
    const inThirtyMinutes = new Date(
      Math.ceil((Date.now() + 1) / 1_800_000) * 1_800_000,
    );

    const result = await createPublicBooking(
      bookingInput({ serviceId, barberId, startsAt: inThirtyMinutes }),
      { ip: IP },
    );

    expect(result.ok).toBe(false);
    expect(result.ok === false && result.code).toBe("SLOT_TAKEN");
  });

  it("recusa UUID inválido e data de calendário inexistente", async () => {
    const { date, serviceId, barberId } = await seedAvailability();

    const badDate = await getAvailabilityForDate({
      barberId,
      serviceId,
      date: "2026-02-31",
    });
    expect(badDate).toMatchObject({ ok: false, code: "VALIDATION" });

    const badId = await getAvailabilityForDate({
      barberId: "nao-e-uuid",
      serviceId,
      date,
    });
    expect(badId).toMatchObject({ ok: false, code: "VALIDATION" });
  });

  it("corrida: duas submissões simultâneas geram uma única reserva", async () => {
    const { date, serviceId, barberId } = await seedAvailability();
    const startsAt = at(date, "11:00");

    const results = await Promise.all([
      createPublicBooking(
        bookingInput({
          serviceId,
          barberId,
          startsAt,
          phone: distinctPhone(1),
        }),
        { ip: IP },
      ),
      createPublicBooking(
        bookingInput({
          serviceId,
          barberId,
          startsAt,
          phone: distinctPhone(2),
        }),
        { ip: IP },
      ),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.filter((result) => !result.ok)).toHaveLength(1);

    const [{ count }] = await sql`SELECT count(*)::int AS count FROM appointments`;
    expect(count).toBe(1);
  });

  it("devolve a reserva existente para o mesmo telefone e horário em 10 min", async () => {
    const { date, serviceId, barberId } = await seedAvailability();
    const startsAt = at(date, "12:00");

    const first = await createPublicBooking(
      bookingInput({ serviceId, barberId, startsAt }),
      { ip: IP },
    );
    const second = await createPublicBooking(
      bookingInput({ serviceId, barberId, startsAt, name: "Outro Nome" }),
      { ip: IP },
    );

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(second.ok && first.ok && second.data.id === first.data.id).toBe(true);

    const [{ count }] = await sql`SELECT count(*)::int AS count FROM appointments`;
    expect(count).toBe(1);
  });

  it("preserva o nome já cadastrado do cliente", async () => {
    const { date, serviceId, barberId } = await seedAvailability();

    await sql`UPDATE clients SET name = 'Gabriel Antigo'`;

    const result = await createPublicBooking(
      bookingInput({
        serviceId,
        barberId,
        startsAt: at(date, "13:00"),
        name: "Nome Novo",
      }),
      { ip: IP },
    );

    expect(result.ok).toBe(true);

    const [client] = await sql`SELECT name FROM clients LIMIT 1`;
    expect(client.name).toBe("Gabriel Antigo");
  });

  it("ignora pendente vencido na disponibilidade e libera o horário", async () => {
    const { date, serviceId, barberId, clientId } = await seedAvailability();
    const startsAt = at(date, "14:00");

    await sql`
      INSERT INTO appointments
        (client_id, barber_id, service_id, starts_at, ends_at, status, source, token, expires_at)
      VALUES (
        ${clientId}, ${barberId}, ${serviceId},
        ${startsAt.toISOString()},
        ${addMinutes(startsAt, 30).toISOString()},
        'PENDING', 'PUBLIC', 'token-vencido', ${new Date(Date.now() - 60_000).toISOString()}
      )
    `;

    const availability = await getAvailabilityForDate({
      barberId,
      serviceId,
      date,
    });

    expect(availability.ok).toBe(true);
    expect(
      availability.ok &&
        availability.data.some(
          (slot) => slot.start === startsAt.toISOString(),
        ),
    ).toBe(true);

    const result = await createPublicBooking(
      bookingInput({ serviceId, barberId, startsAt, phone: distinctPhone(3) }),
      { ip: IP },
    );

    expect(result.ok).toBe(true);

    const [expired] = await sql`
      SELECT status FROM appointments WHERE token = 'token-vencido'
    `;
    expect(expired.status).toBe("EXPIRED");
  });

  it("limita 10 reservas por IP por hora", async () => {
    const { date, serviceId, barberId } = await seedAvailability();
    const startsAt = at(date, "15:00");
    let lastCode = "";

    for (let attempt = 0; attempt < 11; attempt += 1) {
      const result = await createPublicBooking(
        bookingInput({
          serviceId,
          barberId,
          startsAt,
          phone: distinctPhone(10 + attempt),
        }),
        { ip: "198.51.100.77" },
      );

      lastCode = result.ok ? "OK" : result.code;
    }

    expect(lastCode).toBe("RATE_LIMITED");
  });

  it("limita 6 reservas por telefone por hora", async () => {
    const { date, serviceId, barberId } = await seedAvailability();
    const startsAt = at(date, "16:00");
    const phone = distinctPhone(50);
    let lastCode = "";

    for (let attempt = 0; attempt < 7; attempt += 1) {
      const result = await createPublicBooking(
        bookingInput({ serviceId, barberId, startsAt, phone }),
        { ip: "198.51.100.88" },
      );

      lastCode = result.ok ? "OK" : result.code;
    }

    expect(lastCode).toBe("RATE_LIMITED");
  });
});
