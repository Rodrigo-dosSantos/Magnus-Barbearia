import postgres from "postgres";

const url = process.env.TEST_DATABASE_URL;

if (!url) {
  throw new Error("TEST_DATABASE_URL não definida para os testes de integração");
}

export const sql = postgres(url, { prepare: false, max: 5 });

export async function resetDb(): Promise<void> {
  await sql`TRUNCATE TABLE appointments, time_blocks, subscriptions, plan_services, clients, services, plans, users, barbers, business_hours, settings, rate_limits RESTART IDENTITY CASCADE`;
}

export type Seeded = {
  barberId: string;
  serviceId: string;
  clientId: string;
};

let seedCounter = 0;

export async function seedBarberAndService(
  slug = "gabriel",
): Promise<Seeded> {
  seedCounter += 1;
  const phone = `+5554999${String(seedCounter).padStart(7, "0")}`;

  const [barber] = await sql`
    INSERT INTO barbers (name, slug, whatsapp_e164)
    VALUES (${`Barbeiro ${slug}`}, ${slug}, '+5554991571521')
    RETURNING id
  `;
  const [service] = await sql`
    INSERT INTO services (name, price_cents, duration_min)
    VALUES ('Corte', 5000, 30)
    RETURNING id
  `;
  const [client] = await sql`
    INSERT INTO clients (name, phone_e164)
    VALUES ('Cliente Teste', ${phone})
    RETURNING id
  `;

  return {
    barberId: barber.id as string,
    serviceId: service.id as string,
    clientId: client.id as string,
  };
}

export async function insertAppointment(input: {
  barberId: string;
  clientId: string;
  serviceId: string;
  startsAt: string;
  endsAt: string;
  status: string;
  token?: string;
}): Promise<{ id: string }> {
  const [row] = await sql`
    INSERT INTO appointments (client_id, barber_id, service_id, starts_at, ends_at, status, source, token)
    VALUES (
      ${input.clientId},
      ${input.barberId},
      ${input.serviceId},
      ${input.startsAt},
      ${input.endsAt},
      ${input.status},
      'ADMIN',
      ${input.token ?? crypto.randomUUID()}
    )
    RETURNING id
  `;
  return { id: row.id as string };
}
