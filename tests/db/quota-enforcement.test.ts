import { addDays } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { SessionUser } from "@/lib/authz-guards";
import { createPublicBookingCore as createPublicBooking } from "@/lib/booking/create";
import { transitionAppointment } from "@/lib/appointments/service";
import { createManualAppointmentForActor } from "@/lib/appointments/service";
import { resetDb, seedBarberAndService, sql } from "./helpers";

const TZ = "America/Sao_Paulo";
const IP = "203.0.113.55";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await sql.end();
});

function dateIn(days = 2): string {
  return formatInTimeZone(addDays(new Date(), days), TZ, "yyyy-MM-dd");
}

const date = dateIn();

function at(time: string): Date {
  return fromZonedTime(`${date}T${time}:00`, TZ);
}

type SeededPlan = Awaited<ReturnType<typeof seedPlan>>;

async function seedPlan(options: {
  quota?: number;
  used?: number;
  usageCost?: number;
  covered?: boolean;
  otherService?: boolean;
} = {}) {
  const seeded = await seedBarberAndService();
  const [client] = await sql`
    SELECT phone_e164 FROM clients WHERE id = ${seeded.clientId}
  `;
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();

  await sql`INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING`;
  await sql`
    INSERT INTO business_hours (weekday, opens_at, closes_at)
    VALUES (${weekday}, '09:00', '19:00')
  `;

  if (options.usageCost) {
    await sql`UPDATE services SET plan_usage_cost = ${options.usageCost}`;
  }

  const [coveredService] = options.otherService
    ? await sql`
        INSERT INTO services (name, price_cents, duration_min)
        VALUES ('Barba', 3500, 30)
        RETURNING id
      `
    : [{ id: seeded.serviceId }];

  const [plan] = await sql`
    INSERT INTO plans (name, price_cents, quota, cycle_days)
    VALUES ('Mensal', 15000, ${options.quota ?? 4}, 30)
    RETURNING id
  `;

  if (options.covered !== false) {
    await sql`
      INSERT INTO plan_services (plan_id, service_id)
      VALUES (${plan.id}, ${coveredService.id})
    `;
  }

  const [subscription] = await sql`
    INSERT INTO subscriptions
      (client_id, plan_id, cycle_start, cycle_end, quota_total, used_count, status)
    VALUES (
      ${seeded.clientId}, ${plan.id}, now() - interval '1 day',
      now() + interval '29 days', ${options.quota ?? 4}, ${options.used ?? 0}, 'ACTIVE'
    )
    RETURNING id
  `;

  return {
    ...seeded,
    phone: client.phone_e164 as string,
    planId: plan.id as string,
    subscriptionId: subscription.id as string,
  };
}

async function ownerActor(): Promise<SessionUser> {
  const [row] = await sql`
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('Dono', 'owner@magnus.local', 'x', 'OWNER')
    RETURNING id
  `;

  return {
    id: row.id as string,
    name: "Dono",
    email: "owner@magnus.local",
    role: "OWNER",
    barberId: null,
    mustChangePassword: false,
  };
}

function bookingInput(base: SeededPlan, time: string) {
  return {
    serviceId: base.serviceId,
    barberId: base.barberId,
    startsAt: at(time).toISOString(),
    name: "Cliente Teste",
    phone: base.phone,
  };
}

async function usedCount(subscriptionId: string): Promise<number> {
  const [row] = await sql`
    SELECT used_count FROM subscriptions WHERE id = ${subscriptionId}
  `;
  return row.used_count as number;
}

async function insertCoveredPending(
  base: SeededPlan,
  time: string,
): Promise<string> {
  const startsAt = at(time);
  const [row] = await sql`
    INSERT INTO appointments
      (client_id, barber_id, service_id, starts_at, ends_at, status, source, token,
       covered_by_plan, subscription_id, plan_usage_cost, expires_at)
    VALUES (
      ${base.clientId}, ${base.barberId}, ${base.serviceId},
      ${startsAt.toISOString()},
      ${new Date(startsAt.getTime() + 30 * 60 * 1000).toISOString()},
      'PENDING', 'PUBLIC', ${crypto.randomUUID()},
      true, ${base.subscriptionId}, 1,
      ${new Date(Date.now() + 3_600_000).toISOString()}
    )
    RETURNING id
  `;
  return row.id as string;
}

describe("cota no agendamento público", () => {
  it("quatro pendentes cobertos bloqueiam a quinta reserva", async () => {
    const base = await seedPlan({ quota: 4 });

    for (const time of ["09:00", "09:30", "10:00", "10:30"]) {
      const result = await createPublicBooking(bookingInput(base, time), {
        ip: IP,
      });
      expect(result.ok).toBe(true);
    }

    const fifth = await createPublicBooking(bookingInput(base, "11:00"), {
      ip: IP,
    });

    expect(fifth).toMatchObject({ ok: false, code: "QUOTA_EXHAUSTED" });

    const [row] = await sql`
      SELECT count(*)::int AS count FROM appointments
    `;
    expect(row.count).toBe(4);
  });

  it("serviço fora do plano vira avulso", async () => {
    const base = await seedPlan({ otherService: true });

    const result = await createPublicBooking(bookingInput(base, "09:00"), {
      ip: IP,
    });

    expect(result.ok).toBe(true);

    const [row] = await sql`
      SELECT covered_by_plan FROM appointments LIMIT 1
    `;
    expect(row.covered_by_plan).toBe(false);
  });

  it("custo 2 consome dois usos", async () => {
    const base = await seedPlan({ quota: 4, usageCost: 2 });

    for (const time of ["09:00", "09:30"]) {
      const result = await createPublicBooking(bookingInput(base, time), {
        ip: IP,
      });
      expect(result.ok).toBe(true);
    }

    const third = await createPublicBooking(bookingInput(base, "10:00"), {
      ip: IP,
    });

    expect(third).toMatchObject({ ok: false, code: "QUOTA_EXHAUSTED" });
  });
});

describe("consumo e devolução na operação", () => {
  it("confirmação consome um uso", async () => {
    const base = await seedPlan({});
    const owner = await ownerActor();
    const booking = await createPublicBooking(bookingInput(base, "09:00"), {
      ip: IP,
    });

    if (!booking.ok) {
      throw new Error("reserva falhou");
    }

    const result = await transitionAppointment(
      owner,
      booking.data.id,
      "CONFIRMED",
    );
    expect(result.ok).toBe(true);
    expect(await usedCount(base.subscriptionId)).toBe(1);

    const [row] = await sql`
      SELECT plan_consumed_at FROM appointments WHERE id = ${booking.data.id}
    `;
    expect(row.plan_consumed_at).not.toBeNull();
  });

  it("cancelar devolve o uso", async () => {
    const base = await seedPlan({});
    const owner = await ownerActor();
    const booking = await createPublicBooking(bookingInput(base, "09:00"), {
      ip: IP,
    });

    if (!booking.ok) {
      throw new Error("reserva falhou");
    }

    await transitionAppointment(owner, booking.data.id, "CONFIRMED");
    const canceled = await transitionAppointment(
      owner,
      booking.data.id,
      "CANCELED",
    );

    expect(canceled.ok).toBe(true);
    expect(await usedCount(base.subscriptionId)).toBe(0);
  });

  it("no-show mantém o uso consumido", async () => {
    const base = await seedPlan({});
    const owner = await ownerActor();
    const booking = await createPublicBooking(bookingInput(base, "09:00"), {
      ip: IP,
    });

    if (!booking.ok) {
      throw new Error("reserva falhou");
    }

    await transitionAppointment(owner, booking.data.id, "CONFIRMED");
    const noShow = await transitionAppointment(
      owner,
      booking.data.id,
      "NO_SHOW",
    );

    expect(noShow.ok).toBe(true);
    expect(await usedCount(base.subscriptionId)).toBe(1);
  });

  it("agendamento manual coberto consome na criação", async () => {
    const base = await seedPlan({});
    const owner = await ownerActor();

    const result = await createManualAppointmentForActor(owner, {
      barberId: base.barberId,
      serviceId: base.serviceId,
      date,
      time: "14:00",
      clientName: "Cliente Balcão",
      clientPhone: base.phone,
    });

    expect(result.ok).toBe(true);
    expect(await usedCount(base.subscriptionId)).toBe(1);

    const [row] = await sql`
      SELECT covered_by_plan, plan_consumed_at FROM appointments LIMIT 1
    `;
    expect(row.covered_by_plan).toBe(true);
    expect(row.plan_consumed_at).not.toBeNull();
  });

  it("reenvio do mesmo pedido devolve a reserva mesmo com a cota cheia", async () => {
    const base = await seedPlan({ quota: 1 });

    const first = await createPublicBooking(bookingInput(base, "09:00"), {
      ip: IP,
    });
    const second = await createPublicBooking(bookingInput(base, "09:00"), {
      ip: IP,
    });

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);

    if (first.ok && second.ok) {
      expect(second.data.id).toBe(first.data.id);
    }

    const [row] = await sql`SELECT count(*)::int AS count FROM appointments`;
    expect(row.count).toBe(1);
  });

  it("confirma como avulso quando a cota estourou", async () => {
    const base = await seedPlan({ quota: 1, used: 1 });
    const owner = await ownerActor();
    const id = await insertCoveredPending(base, "09:00");

    const result = await transitionAppointment(owner, id, "CONFIRMED", {
      overrideCoverage: true,
    });

    expect(result.ok).toBe(true);
    expect(await usedCount(base.subscriptionId)).toBe(1);

    const [row] = await sql`
      SELECT status, covered_by_plan, plan_consumed_at
      FROM appointments WHERE id = ${id}
    `;
    expect(row.status).toBe("CONFIRMED");
    expect(row.covered_by_plan).toBe(false);
    expect(row.plan_consumed_at).toBeNull();
  });

  it("duas reservas cobertas simultâneas não estouram a cota", async () => {
    const base = await seedPlan({ quota: 1 });

    const results = await Promise.all([
      createPublicBooking(bookingInput(base, "09:00"), { ip: IP }),
      createPublicBooking(bookingInput(base, "09:30"), { ip: IP }),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(
      results.filter(
        (result) => !result.ok && result.code === "QUOTA_EXHAUSTED",
      ),
    ).toHaveLength(1);

    const [row] = await sql`
      SELECT count(*)::int AS count FROM appointments WHERE covered_by_plan = true
    `;
    expect(row.count).toBe(1);
  });

  it("duas confirmações simultâneas não estouram a cota", async () => {
    const base = await seedPlan({ quota: 1 });
    const owner = await ownerActor();
    const first = await insertCoveredPending(base, "09:00");
    const second = await insertCoveredPending(base, "09:30");

    const results = await Promise.all([
      transitionAppointment(owner, first, "CONFIRMED"),
      transitionAppointment(owner, second, "CONFIRMED"),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(
      results.filter(
        (result) => !result.ok && result.code === "QUOTA_EXHAUSTED",
      ),
    ).toHaveLength(1);
    expect(await usedCount(base.subscriptionId)).toBe(1);
  });
});
