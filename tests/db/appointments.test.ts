import { addDays, addMinutes } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { SessionUser } from "@/lib/authz-guards";
import {
  createManualAppointmentForActor,
  createTimeBlockForActor,
  transitionAppointment,
} from "@/lib/appointments/service";
import { getAppointmentsList } from "@/lib/queries/agenda";
import { getAvailabilityForDate } from "@/lib/queries/availability";
import { resetDb, seedBarberAndService, sql } from "./helpers";

const TZ = "America/Sao_Paulo";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await sql.end();
});

function futureDate(days = 2): string {
  return formatInTimeZone(addDays(new Date(), days), TZ, "yyyy-MM-dd");
}

const date = futureDate();

function at(dateValue: string, time: string): Date {
  return fromZonedTime(`${dateValue}T${time}:00`, TZ);
}

function actor(
  id: string,
  role: "OWNER" | "BARBER",
  barberId: string | null,
): SessionUser {
  return {
    id,
    name: role === "OWNER" ? "Dono" : "Barbeiro",
    email: `${id}@magnus.local`,
    role,
    barberId,
    mustChangePassword: false,
  };
}

async function seedActors() {
  const first = await seedBarberAndService("gabriel");
  const second = await seedBarberAndService("diego");

  const [ownerRow] = await sql`
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('Dono', 'owner@magnus.local', 'x', 'OWNER')
    RETURNING id
  `;
  const [barberARow] = await sql`
    INSERT INTO users (name, email, password_hash, role, barber_id)
    VALUES ('Gabriel', 'gabriel@magnus.local', 'x', 'BARBER', ${first.barberId})
    RETURNING id
  `;
  const [barberBRow] = await sql`
    INSERT INTO users (name, email, password_hash, role, barber_id)
    VALUES ('Diego', 'diego@magnus.local', 'x', 'BARBER', ${second.barberId})
    RETURNING id
  `;

  return {
    owner: actor(ownerRow.id as string, "OWNER", null),
    barberA: actor(barberARow.id as string, "BARBER", first.barberId),
    barberB: actor(barberBRow.id as string, "BARBER", second.barberId),
    first,
    second,
  };
}

async function insertAppointment(input: {
  barberId: string;
  clientId: string;
  serviceId: string;
  startsAt: Date;
  status: string;
}): Promise<string> {
  const endsAt = addMinutes(input.startsAt, 30);
  const [row] = await sql`
    INSERT INTO appointments
      (client_id, barber_id, service_id, starts_at, ends_at, status, source, token, confirmed_at, expires_at)
    VALUES (
      ${input.clientId}, ${input.barberId}, ${input.serviceId},
      ${input.startsAt.toISOString()}, ${endsAt.toISOString()},
      ${input.status}, 'ADMIN', ${crypto.randomUUID()},
      ${input.status === "CONFIRMED" ? new Date().toISOString() : null},
      ${input.status === "PENDING" ? new Date(Date.now() + 3_600_000).toISOString() : null}
    )
    RETURNING id
  `;
  return row.id as string;
}

describe("transições operacionais", () => {
  it("confirma um pendente gravando confirmedAt", async () => {
    const { owner, first } = await seedActors();
    const id = await insertAppointment({
      barberId: first.barberId,
      clientId: first.clientId,
      serviceId: first.serviceId,
      startsAt: at(date, "10:00"),
      status: "PENDING",
    });

    const result = await transitionAppointment(owner, id, "CONFIRMED");
    expect(result.ok).toBe(true);

    const [row] = await sql`SELECT status, confirmed_at FROM appointments WHERE id = ${id}`;
    expect(row.status).toBe("CONFIRMED");
    expect(row.confirmed_at).not.toBeNull();
  });

  it("recusa concluir um agendamento ainda pendente", async () => {
    const { owner, first } = await seedActors();
    const id = await insertAppointment({
      barberId: first.barberId,
      clientId: first.clientId,
      serviceId: first.serviceId,
      startsAt: at(date, "10:00"),
      status: "PENDING",
    });

    const result = await transitionAppointment(owner, id, "COMPLETED");
    expect(result).toMatchObject({ ok: false, code: "INVALID_TRANSITION" });
  });

  it("expira um pendente vencido antes de confirmar", async () => {
    const { owner, first } = await seedActors();
    const id = await insertAppointment({
      barberId: first.barberId,
      clientId: first.clientId,
      serviceId: first.serviceId,
      startsAt: at(date, "10:00"),
      status: "PENDING",
    });
    await sql`
      UPDATE appointments
      SET expires_at = ${new Date(Date.now() - 60_000).toISOString()}
      WHERE id = ${id}
    `;

    const result = await transitionAppointment(owner, id, "CONFIRMED");
    expect(result).toMatchObject({ ok: false, code: "EXPIRED" });

    const [row] = await sql`
      SELECT status FROM appointments WHERE id = ${id}
    `;
    expect(row.status).toBe("EXPIRED");
  });

  it("não lista pendente vencido no histórico", async () => {
    const { first } = await seedActors();
    const id = await insertAppointment({
      barberId: first.barberId,
      clientId: first.clientId,
      serviceId: first.serviceId,
      startsAt: at(date, "10:00"),
      status: "PENDING",
    });
    await sql`
      UPDATE appointments
      SET expires_at = ${new Date(Date.now() - 60_000).toISOString()}
      WHERE id = ${id}
    `;

    const list = await getAppointmentsList({ status: "ALL" });
    expect(list.some((appointment) => appointment.id === id)).toBe(false);
  });

  it("recusa id inválido antes de consultar o banco", async () => {
    const { owner } = await seedActors();
    const result = await transitionAppointment(owner, "nao-e-uuid", "CONFIRMED");
    expect(result).toMatchObject({ ok: false, code: "VALIDATION" });
  });

  it("barbeiro não altera agendamento de outro barbeiro", async () => {
    const { barberB, first } = await seedActors();
    const id = await insertAppointment({
      barberId: first.barberId,
      clientId: first.clientId,
      serviceId: first.serviceId,
      startsAt: at(date, "10:00"),
      status: "PENDING",
    });

    const result = await transitionAppointment(barberB, id, "CONFIRMED");
    expect(result).toMatchObject({ ok: false, code: "FORBIDDEN" });
  });

  it("dono cancela e registra quem cancelou", async () => {
    const { owner, first } = await seedActors();
    const id = await insertAppointment({
      barberId: first.barberId,
      clientId: first.clientId,
      serviceId: first.serviceId,
      startsAt: at(date, "10:00"),
      status: "CONFIRMED",
    });

    const result = await transitionAppointment(owner, id, "CANCELED", {
      reason: "Cliente pediu",
    });
    expect(result.ok).toBe(true);

    const [row] = await sql`
      SELECT status, canceled_at, canceled_by, notes
      FROM appointments WHERE id = ${id}
    `;
    expect(row.status).toBe("CANCELED");
    expect(row.canceled_at).not.toBeNull();
    expect(row.canceled_by).toBe(owner.id);
    expect(row.notes).toContain("Cliente pediu");
  });
});

describe("agendamento manual", () => {
  it("cria já confirmado com origem ADMIN e fim pela duração", async () => {
    const { owner, first } = await seedActors();

    const result = await createManualAppointmentForActor(owner, {
      barberId: first.barberId,
      serviceId: first.serviceId,
      date,
      time: "10:00",
      clientName: "Cliente Balcão",
      clientPhone: "+5554999157152",
    });

    expect(result.ok).toBe(true);

    const [row] = await sql`
      SELECT status, source, starts_at, ends_at
      FROM appointments
      WHERE id = ${result.ok ? result.data.id : ""}
    `;
    expect(row.status).toBe("CONFIRMED");
    expect(row.source).toBe("ADMIN");
    expect(new Date(row.ends_at).getTime() - new Date(row.starts_at).getTime()).toBe(
      30 * 60 * 1000,
    );
  });

  it("recusa sobreposição com agendamento ativo", async () => {
    const { owner, first } = await seedActors();
    await insertAppointment({
      barberId: first.barberId,
      clientId: first.clientId,
      serviceId: first.serviceId,
      startsAt: at(date, "10:00"),
      status: "CONFIRMED",
    });

    const result = await createManualAppointmentForActor(owner, {
      barberId: first.barberId,
      serviceId: first.serviceId,
      date,
      time: "10:15",
      clientName: "Cliente Balcão",
      clientPhone: "+5554999157152",
    });

    expect(result).toMatchObject({ ok: false, code: "SLOT_TAKEN" });
  });

  it("expira pendentes vencidos antes de criar", async () => {
    const { owner, first } = await seedActors();
    const stale = await insertAppointment({
      barberId: first.barberId,
      clientId: first.clientId,
      serviceId: first.serviceId,
      startsAt: at(date, "10:00"),
      status: "PENDING",
    });
    await sql`UPDATE appointments SET expires_at = ${new Date(Date.now() - 60_000).toISOString()} WHERE id = ${stale}`;

    const result = await createManualAppointmentForActor(owner, {
      barberId: first.barberId,
      serviceId: first.serviceId,
      date,
      time: "10:00",
      clientName: "Cliente Balcão",
      clientPhone: "+5554999157152",
    });

    expect(result.ok).toBe(true);

    const [row] = await sql`SELECT status FROM appointments WHERE id = ${stale}`;
    expect(row.status).toBe("EXPIRED");
  });

  it("barbeiro não cria para outro barbeiro", async () => {
    const { barberA, second } = await seedActors();

    const result = await createManualAppointmentForActor(barberA, {
      barberId: second.barberId,
      serviceId: second.serviceId,
      date,
      time: "11:00",
      clientName: "Cliente Balcão",
      clientPhone: "+5554999157152",
    });

    expect(result).toMatchObject({ ok: false, code: "FORBIDDEN" });
  });
});

describe("bloqueio de horário", () => {
  it("recusa bloqueio sobre agendamento ativo", async () => {
    const { owner, first } = await seedActors();
    await insertAppointment({
      barberId: first.barberId,
      clientId: first.clientId,
      serviceId: first.serviceId,
      startsAt: at(date, "10:00"),
      status: "CONFIRMED",
    });

    const result = await createTimeBlockForActor(owner, {
      barberId: first.barberId,
      date,
      startsAt: "10:00",
      endsAt: "11:00",
      reason: "Médico",
    });

    expect(result).toMatchObject({ ok: false, code: "SLOT_TAKEN" });
  });

  it("recusa fim menor ou igual ao início", async () => {
    const { owner, first } = await seedActors();

    const result = await createTimeBlockForActor(owner, {
      barberId: first.barberId,
      date,
      startsAt: "11:00",
      endsAt: "11:00",
      reason: "Pausa",
    });

    expect(result).toMatchObject({ ok: false, code: "VALIDATION" });
  });

  it("remove o horário da disponibilidade pública", async () => {
    const { owner, first } = await seedActors();
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();

    await sql`INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING`;
    await sql`
      INSERT INTO business_hours (weekday, opens_at, closes_at)
      VALUES (${weekday}, '09:00', '19:00')
    `;

    const result = await createTimeBlockForActor(owner, {
      barberId: first.barberId,
      date,
      startsAt: "10:00",
      endsAt: "10:30",
      reason: "Médico",
    });
    expect(result.ok).toBe(true);

    const availability = await getAvailabilityForDate({
      barberId: first.barberId,
      serviceId: first.serviceId,
      date,
    });

    expect(availability.ok).toBe(true);

    if (availability.ok) {
      const starts = availability.data.map((slot) => slot.start);
      expect(starts).not.toContain(at(date, "10:00").toISOString());
      expect(starts).toContain(at(date, "10:30").toISOString());
    }
  });
});
