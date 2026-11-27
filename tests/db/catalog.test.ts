import { addMinutes } from "date-fns";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createBarberAsActor,
  resetBarberPasswordAsActor,
  setBarberActiveAsActor,
  setServiceActiveAsActor,
  upsertServiceAsActor,
} from "@/lib/catalog/service";
import type { SessionUser } from "@/lib/authz-guards";
import { verifyPassword } from "@/lib/password";
import { getClientDetail } from "@/lib/queries/catalog";
import { resetDb, seedBarberAndService, sql } from "./helpers";

const owner: SessionUser = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Dono",
  email: "owner@magnus.local",
  role: "OWNER",
  barberId: null,
  mustChangePassword: false,
};

const barberActor: SessionUser = {
  id: "00000000-0000-4000-8000-000000000002",
  name: "Barbeiro",
  email: "barber@magnus.local",
  role: "BARBER",
  barberId: "00000000-0000-4000-8000-000000000003",
  mustChangePassword: false,
};

const validService = {
  name: "Corte",
  description: "",
  priceCents: 4500,
  durationMin: 30,
  kind: "INDIVIDUAL" as const,
  planUsageCost: 1,
};

const validBarber = {
  name: "Diego",
  whatsapp: "(54) 99915-7152",
  email: "diego@magnus.local",
  tempPassword: "senha-temporaria",
  bio: "",
  photoUrl: "",
};

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await sql.end();
});

describe("serviços", () => {
  it("cria e atualiza um serviço", async () => {
    const created = await upsertServiceAsActor(owner, validService);
    expect(created.ok).toBe(true);

    if (!created.ok) {
      return;
    }

    const updated = await upsertServiceAsActor(owner, {
      ...validService,
      id: created.data.id,
      priceCents: 5000,
      name: "Corte premium",
    });
    expect(updated.ok).toBe(true);

    const [row] = await sql`SELECT name, price_cents FROM services`;
    expect(row.name).toBe("Corte premium");
    expect(row.price_cents).toBe(5000);
  });

  it("recusa dados inválidos", async () => {
    const result = await upsertServiceAsActor(owner, {
      ...validService,
      durationMin: 33,
    });

    expect(result).toMatchObject({ ok: false, code: "VALIDATION" });
  });

  it("desativar não apaga o serviço nem o histórico", async () => {
    const { serviceId } = await seedBarberAndService();

    const result = await setServiceActiveAsActor(owner, serviceId, false);
    expect(result.ok).toBe(true);

    const [row] = await sql`SELECT active FROM services WHERE id = ${serviceId}`;
    expect(row.active).toBe(false);
  });

  it("barbeiro não pode criar serviço", async () => {
    const result = await upsertServiceAsActor(barberActor, validService);
    expect(result).toMatchObject({ ok: false, code: "FORBIDDEN" });
  });
});

describe("barbeiros", () => {
  it("cria barbeiro e usuário com senha temporária hasheada", async () => {
    const result = await createBarberAsActor(owner, validBarber);
    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    const [user] = await sql`
      SELECT email, role, must_change_password, password_hash, barber_id
      FROM users WHERE id = ${result.data.userId}
    `;

    expect(user.email).toBe("diego@magnus.local");
    expect(user.role).toBe("BARBER");
    expect(user.must_change_password).toBe(true);
    expect(user.password_hash).not.toContain("senha-temporaria");
    await expect(
      verifyPassword("senha-temporaria", user.password_hash),
    ).resolves.toBe(true);

    const [barber] = await sql`
      SELECT whatsapp_e164 FROM barbers WHERE id = ${result.data.barberId}
    `;
    expect(barber.whatsapp_e164).toBe("+5554999157152");
  });

  it("recusa e-mail duplicado", async () => {
    await createBarberAsActor(owner, validBarber);
    const second = await createBarberAsActor(owner, {
      ...validBarber,
      name: "Outro",
    });

    expect(second).toMatchObject({ ok: false, code: "EMAIL_TAKEN" });
  });

  it("desativa sem excluir e mantém agendamentos", async () => {
    const { barberId, serviceId, clientId } = await seedBarberAndService();
    await sql`
      INSERT INTO users (name, email, password_hash, role, barber_id)
      VALUES ('Barbeiro', 'desativado@magnus.local', 'x', 'BARBER', ${barberId})
    `;
    const startsAt = new Date(Date.now() + 86_400_000);

    await sql`
      INSERT INTO appointments
        (client_id, barber_id, service_id, starts_at, ends_at, status, source, token, confirmed_at)
      VALUES (
        ${clientId}, ${barberId}, ${serviceId},
        ${startsAt.toISOString()}, ${addMinutes(startsAt, 30).toISOString()},
        'CONFIRMED', 'ADMIN', ${crypto.randomUUID()}, now()
      )
    `;

    const result = await setBarberActiveAsActor(owner, barberId, false);
    expect(result.ok).toBe(true);

    const [barber] = await sql`SELECT active FROM barbers WHERE id = ${barberId}`;
    const [user] = await sql`
      SELECT active FROM users WHERE barber_id = ${barberId}
    `;
    const [{ count }] = await sql`SELECT count(*)::int AS count FROM appointments`;
    expect(barber.active).toBe(false);
    expect(user.active).toBe(false);
    expect(count).toBe(1);
  });

  it("redefine a senha e força troca no próximo acesso", async () => {
    const created = await createBarberAsActor(owner, validBarber);

    if (!created.ok) {
      throw new Error("falha ao criar barbeiro");
    }

    const result = await resetBarberPasswordAsActor(
      owner,
      created.data.barberId,
      "nova-senha-temp",
    );
    expect(result.ok).toBe(true);

    const [user] = await sql`
      SELECT password_hash, must_change_password FROM users
      WHERE barber_id = ${created.data.barberId}
    `;
    expect(user.must_change_password).toBe(true);
    await expect(
      verifyPassword("nova-senha-temp", user.password_hash),
    ).resolves.toBe(true);
  });

  it("não consulta cliente com id inválido", async () => {
    expect(await getClientDetail("nao-e-uuid")).toBeNull();
  });

  it("barbeiro não pode cadastrar outro barbeiro", async () => {
    const result = await createBarberAsActor(barberActor, validBarber);
    expect(result).toMatchObject({ ok: false, code: "FORBIDDEN" });
  });
});
