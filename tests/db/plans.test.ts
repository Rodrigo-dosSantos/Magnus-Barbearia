import { addDays } from "date-fns";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { SessionUser } from "@/lib/authz-guards";
import { getPlanEligibility } from "@/lib/plans/eligibility";
import {
  createSubscriptionAsActor,
  renewSubscriptionAsActor,
  cancelSubscriptionAsActor,
  upsertPlanAsActor,
} from "@/lib/plans/service";
import { resetDb, seedBarberAndService, sql } from "./helpers";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await sql.end();
});

const owner: SessionUser = {
  id: "00000000-0000-4000-8000-000000000010",
  name: "Dono",
  email: "owner@magnus.local",
  role: "OWNER",
  barberId: null,
  mustChangePassword: false,
};

async function seedBase(options: {
  quota?: number;
  usageCost?: number;
  covered?: boolean;
  cycleEnd?: Date;
}) {
  const seeded = await seedBarberAndService();
  const [client] = await sql`
    SELECT phone_e164 FROM clients WHERE id = ${seeded.clientId}
  `;

  if (options.usageCost) {
    await sql`UPDATE services SET plan_usage_cost = ${options.usageCost}`;
  }

  const [plan] = await sql`
    INSERT INTO plans (name, price_cents, quota, cycle_days)
    VALUES ('Mensal', 15000, ${options.quota ?? 4}, 30)
    RETURNING id
  `;

  if (options.covered !== false) {
    await sql`
      INSERT INTO plan_services (plan_id, service_id)
      VALUES (${plan.id}, ${seeded.serviceId})
    `;
  }

  const [subscription] = await sql`
    INSERT INTO subscriptions
      (client_id, plan_id, cycle_start, cycle_end, quota_total, status)
    VALUES (
      ${seeded.clientId}, ${plan.id}, now() - interval '1 day',
      ${(options.cycleEnd ?? addDays(new Date(), 29)).toISOString()},
      ${options.quota ?? 4}, 'ACTIVE'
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

async function insertCoveredPending(input: {
  seeded: { barberId: string; clientId: string; serviceId: string };
  subscriptionId: string;
  startsAt: Date;
  usageCost?: number;
  status?: string;
  consumed?: boolean;
}) {
  const usageCost = input.usageCost ?? 1;
  const endsAt = new Date(input.startsAt.getTime() + 30 * 60 * 1000);
  const [row] = await sql`
    INSERT INTO appointments
      (client_id, barber_id, service_id, starts_at, ends_at, status, source, token,
       covered_by_plan, subscription_id, plan_usage_cost, plan_consumed_at, expires_at)
    VALUES (
      ${input.seeded.clientId}, ${input.seeded.barberId}, ${input.seeded.serviceId},
      ${input.startsAt.toISOString()}, ${endsAt.toISOString()},
      ${input.status ?? "PENDING"}, 'PUBLIC', ${crypto.randomUUID()},
      true, ${input.subscriptionId}, ${usageCost},
      ${input.consumed ? new Date().toISOString() : null},
      ${new Date(Date.now() + 3_600_000).toISOString()}
    )
    RETURNING id
  `;

  return row.id as string;
}

describe("elegibilidade do plano", () => {
  it("cobre um serviço do plano com cota livre", async () => {
    const base = await seedBase({});

    const result = await getPlanEligibility({
      phoneE164: base.phone,
      serviceId: base.serviceId,
    });

    expect(result.isSubscriber).toBe(true);
    expect(result.serviceCovered).toBe(true);
    expect(result.covered).toBe(true);
    expect(result.remainingUses).toBe(4);
    expect(result.planName).toBe("Mensal");
  });

  it("não cobre serviço fora da lista", async () => {
    const base = await seedBase({ covered: false });

    const result = await getPlanEligibility({
      phoneE164: base.phone,
      serviceId: base.serviceId,
    });

    expect(result.isSubscriber).toBe(true);
    expect(result.serviceCovered).toBe(false);
    expect(result.covered).toBe(false);
    expect(result.reason).toBe("SERVICE_NOT_COVERED");
  });

  it("desconta pendentes cobertos provisoriamente", async () => {
    const base = await seedBase({});
    const startsAt = new Date(Date.now() + 86_400_000);

    await insertCoveredPending({ seeded: base, subscriptionId: base.subscriptionId, startsAt });
    await insertCoveredPending({
      seeded: base,
      subscriptionId: base.subscriptionId,
      startsAt: new Date(startsAt.getTime() + 1_800_000),
    });

    const result = await getPlanEligibility({
      phoneE164: base.phone,
      serviceId: base.serviceId,
    });

    expect(result.pendingCoveredUses).toBe(2);
    expect(result.remainingUses).toBe(2);
    expect(result.covered).toBe(true);
  });

  it("cota esgotada bloqueia a cobertura", async () => {
    const base = await seedBase({ quota: 1 });
    await insertCoveredPending({
      seeded: base,
      subscriptionId: base.subscriptionId,
      startsAt: new Date(Date.now() + 86_400_000),
    });

    const result = await getPlanEligibility({
      phoneE164: base.phone,
      serviceId: base.serviceId,
    });

    expect(result.remainingUses).toBe(0);
    expect(result.covered).toBe(false);
    expect(result.reason).toBe("QUOTA_EXHAUSTED");
  });

  it("respeita o custo em usos do serviço", async () => {
    const base = await seedBase({ usageCost: 2 });
    const startsAt = new Date(Date.now() + 86_400_000);

    await insertCoveredPending({ seeded: base, subscriptionId: base.subscriptionId, startsAt });
    await insertCoveredPending({
      seeded: base,
      subscriptionId: base.subscriptionId,
      startsAt: new Date(startsAt.getTime() + 1_800_000),
    });

    const result = await getPlanEligibility({
      phoneE164: base.phone,
      serviceId: base.serviceId,
    });

    expect(result.usageCost).toBe(2);
    expect(result.remainingUses).toBe(2);
    expect(result.covered).toBe(true);
  });

  it("ciclo vencido não cobre", async () => {
    const base = await seedBase({
      cycleEnd: new Date(Date.now() - 86_400_000),
    });

    const result = await getPlanEligibility({
      phoneE164: base.phone,
      serviceId: base.serviceId,
    });

    expect(result.isSubscriber).toBe(false);
    expect(result.covered).toBe(false);
  });

  it("telefone sem assinatura não cobre", async () => {
    const base = await seedBase({});

    const result = await getPlanEligibility({
      phoneE164: "+5554999111111",
      serviceId: base.serviceId,
    });

    expect(result.isSubscriber).toBe(false);
  });
});

describe("gestão de assinaturas", () => {
  it("cria assinatura com a cota do plano", async () => {
    const seeded = await seedBarberAndService();
    const [plan] = await sql`
      INSERT INTO plans (name, price_cents, quota, cycle_days)
      VALUES ('Mensal', 15000, 4, 30) RETURNING id
    `;
    const today = new Date().toISOString().slice(0, 10);

    const result = await createSubscriptionAsActor(owner, {
      clientId: seeded.clientId,
      planId: plan.id as string,
      startDate: today,
    });

    expect(result.ok).toBe(true);

    const [subscription] = await sql`
      SELECT quota_total, used_count, status FROM subscriptions LIMIT 1
    `;
    expect(subscription.quota_total).toBe(4);
    expect(subscription.used_count).toBe(0);
    expect(subscription.status).toBe("ACTIVE");
  });

  it("recusa segunda assinatura ativa para o mesmo cliente", async () => {
    const base = await seedBase({});
    const today = new Date().toISOString().slice(0, 10);

    const result = await createSubscriptionAsActor(owner, {
      clientId: base.clientId,
      planId: base.planId,
      startDate: today,
    });

    expect(result).toMatchObject({ ok: false, code: "ALREADY_ACTIVE" });
  });

  it("recusa data de calendário inexistente na assinatura", async () => {
    const base = await seedBase({});

    const result = await createSubscriptionAsActor(owner, {
      clientId: base.clientId,
      planId: base.planId,
      startDate: "2026-02-31",
    });

    expect(result).toMatchObject({ ok: false, code: "VALIDATION" });
  });

  it("renova encerrando o ciclo anterior e zerando a cota", async () => {
    const base = await seedBase({});
    await sql`UPDATE subscriptions SET used_count = 3`;

    const result = await renewSubscriptionAsActor(owner, base.subscriptionId);
    expect(result.ok).toBe(true);

    const rows = await sql`
      SELECT status, used_count, renewed_from_id FROM subscriptions
      ORDER BY created_at
    `;
    expect(rows).toHaveLength(2);
    expect(rows[0].status).toBe("ENDED");
    expect(rows[1].status).toBe("ACTIVE");
    expect(rows[1].used_count).toBe(0);
    expect(rows[1].renewed_from_id).toBe(base.subscriptionId);

    const [client] = await sql`
      SELECT phone_e164 FROM clients WHERE id = ${base.clientId}
    `;
    const eligibility = await getPlanEligibility({
      phoneE164: client.phone_e164 as string,
      serviceId: base.serviceId,
    });
    expect(eligibility.isSubscriber).toBe(true);
    expect(eligibility.remainingUses).toBe(4);
  });

  it("cancela assinatura ativa", async () => {
    const base = await seedBase({});

    const result = await cancelSubscriptionAsActor(owner, base.subscriptionId);
    expect(result.ok).toBe(true);

    const [row] = await sql`SELECT status FROM subscriptions`;
    expect(row.status).toBe("CANCELED");
  });

  it("cria e atualiza plano com serviços cobertos", async () => {
    const seeded = await seedBarberAndService();

    const created = await upsertPlanAsActor(owner, {
      name: "Mensal",
      priceCents: 15000,
      quota: 4,
      cycleDays: 30,
      serviceIds: [seeded.serviceId],
    });

    expect(created.ok).toBe(true);

    if (!created.ok) {
      return;
    }

    const [coverage] = await sql`
      SELECT count(*)::int AS count FROM plan_services WHERE plan_id = ${created.data.id}
    `;
    expect(coverage.count).toBe(1);
  });
});
