import { eq } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { db } from "@/db";
import { barbers, services, users } from "@/db/schema";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import {
  assertOwner,
  ForbiddenError,
  type SessionUser,
} from "@/lib/authz-guards";
import { hashPassword } from "@/lib/password";
import { normalizePhoneBR } from "@/lib/phone";
import {
  barberCreateSchema,
  barberUpdateSchema,
  resetPasswordSchema,
  serviceInputSchema,
  type BarberCreateInput,
  type BarberUpdateInput,
  type ServiceInput,
} from "@/lib/validation/catalog";

type CreatedBarber = {
  barberId: string;
  userId: string;
};

function forbidden(error: unknown): boolean {
  return error instanceof ForbiddenError;
}

function uniqueViolation(error: unknown): boolean {
  let current: unknown = error;

  for (let depth = 0; depth < 5 && current; depth += 1) {
    if (
      typeof current === "object" &&
      current !== null &&
      "code" in current &&
      (current as { code?: string }).code === "23505"
    ) {
      return true;
    }

    current =
      typeof current === "object" && current !== null && "cause" in current
        ? (current as { cause?: unknown }).cause
        : undefined;
  }

  return false;
}

export async function upsertServiceAsActor(
  actor: SessionUser,
  input: ServiceInput,
): Promise<ActionResult<{ id: string }>> {
  try {
    assertOwner(actor);
  } catch (error) {
    if (forbidden(error)) {
      return fail("FORBIDDEN", "Apenas o dono pode gerenciar serviços");
    }

    throw error;
  }

  const parsed = serviceInputSchema.safeParse(input);

  if (!parsed.success) {
    return fail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Dados inválidos",
    );
  }

  const values = {
    name: parsed.data.name,
    description: parsed.data.description?.trim()
      ? parsed.data.description.trim()
      : null,
    priceCents: parsed.data.priceCents,
    durationMin: parsed.data.durationMin,
    kind: parsed.data.kind,
    planUsageCost: parsed.data.planUsageCost,
    displayOrder: parsed.data.displayOrder ?? 0,
  };

  if (parsed.data.id) {
    const [updated] = await db
      .update(services)
      .set(values)
      .where(eq(services.id, parsed.data.id))
      .returning({ id: services.id });

    if (!updated) {
      return fail("NOT_FOUND", "Serviço não encontrado");
    }

    return ok({ id: updated.id });
  }

  const [created] = await db.insert(services).values(values).returning({
    id: services.id,
  });

  return ok({ id: created.id });
}

export async function setServiceActiveAsActor(
  actor: SessionUser,
  id: string,
  active: boolean,
): Promise<ActionResult<{ id: string; active: boolean }>> {
  try {
    assertOwner(actor);
  } catch (error) {
    if (forbidden(error)) {
      return fail("FORBIDDEN", "Apenas o dono pode gerenciar serviços");
    }

    throw error;
  }

  const [updated] = await db
    .update(services)
    .set({ active })
    .where(eq(services.id, id))
    .returning({ id: services.id, active: services.active });

  if (!updated) {
    return fail("NOT_FOUND", "Serviço não encontrado");
  }

  return ok(updated);
}

export async function reorderServicesAsActor(
  actor: SessionUser,
  ids: string[],
): Promise<ActionResult<{ count: number }>> {
  try {
    assertOwner(actor);
  } catch (error) {
    if (forbidden(error)) {
      return fail("FORBIDDEN", "Apenas o dono pode gerenciar serviços");
    }

    throw error;
  }

  await db.transaction(async (tx) => {
    for (const [index, id] of ids.entries()) {
      await tx
        .update(services)
        .set({ displayOrder: index })
        .where(eq(services.id, id));
    }
  });

  return ok({ count: ids.length });
}

export async function createBarberAsActor(
  actor: SessionUser,
  input: BarberCreateInput,
): Promise<ActionResult<CreatedBarber>> {
  try {
    assertOwner(actor);
  } catch (error) {
    if (forbidden(error)) {
      return fail("FORBIDDEN", "Apenas o dono pode cadastrar barbeiros");
    }

    throw error;
  }

  const parsed = barberCreateSchema.safeParse(input);

  if (!parsed.success) {
    return fail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Dados inválidos",
    );
  }

  const whatsapp = normalizePhoneBR(parsed.data.whatsapp);

  if (!whatsapp) {
    return fail("VALIDATION", "Informe um WhatsApp válido com DDD");
  }

  const passwordHash = await hashPassword(parsed.data.tempPassword);

  try {
    const created = await db.transaction(async (tx) => {
      const [barber] = await tx
        .insert(barbers)
        .values({
          name: parsed.data.name,
          slug: `barber-${randomBytes(4).toString("hex")}`,
          whatsappE164: whatsapp,
          bio: parsed.data.bio?.trim() || null,
          photoUrl: parsed.data.photoUrl?.trim() || null,
          active: true,
          displayOrder: 0,
        })
        .returning();

      const [user] = await tx
        .insert(users)
        .values({
          name: parsed.data.name,
          email: parsed.data.email,
          passwordHash,
          role: "BARBER",
          barberId: barber.id,
          mustChangePassword: true,
          active: true,
        })
        .returning();

      return { barberId: barber.id, userId: user.id };
    });

    return ok(created);
  } catch (error) {
    if (uniqueViolation(error)) {
      return fail("EMAIL_TAKEN", "Já existe um login com esse e-mail");
    }

    throw error;
  }
}

export async function updateBarberAsActor(
  actor: SessionUser,
  input: BarberUpdateInput,
): Promise<ActionResult<{ id: string }>> {
  try {
    assertOwner(actor);
  } catch (error) {
    if (forbidden(error)) {
      return fail("FORBIDDEN", "Apenas o dono pode editar barbeiros");
    }

    throw error;
  }

  const parsed = barberUpdateSchema.safeParse(input);

  if (!parsed.success) {
    return fail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Dados inválidos",
    );
  }

  const whatsapp = normalizePhoneBR(parsed.data.whatsapp);

  if (!whatsapp) {
    return fail("VALIDATION", "Informe um WhatsApp válido com DDD");
  }

  const [updated] = await db
    .update(barbers)
    .set({
      name: parsed.data.name,
      whatsappE164: whatsapp,
      bio: parsed.data.bio?.trim() || null,
      photoUrl: parsed.data.photoUrl?.trim() || null,
    })
    .where(eq(barbers.id, parsed.data.id))
    .returning({ id: barbers.id });

  if (!updated) {
    return fail("NOT_FOUND", "Barbeiro não encontrado");
  }

  return ok(updated);
}

export async function setBarberActiveAsActor(
  actor: SessionUser,
  id: string,
  active: boolean,
): Promise<ActionResult<{ id: string; active: boolean }>> {
  try {
    assertOwner(actor);
  } catch (error) {
    if (forbidden(error)) {
      return fail("FORBIDDEN", "Apenas o dono pode editar barbeiros");
    }

    throw error;
  }

  const updated = await db.transaction(async (tx) => {
    const [barber] = await tx
      .update(barbers)
      .set({ active })
      .where(eq(barbers.id, id))
      .returning({ id: barbers.id, active: barbers.active });

    if (!barber) {
      return null;
    }

    await tx
      .update(users)
      .set({ active })
      .where(eq(users.barberId, id));

    return barber;
  });

  if (!updated) {
    return fail("NOT_FOUND", "Barbeiro não encontrado");
  }

  return ok(updated);
}

export async function resetBarberPasswordAsActor(
  actor: SessionUser,
  barberId: string,
  tempPassword: string,
): Promise<ActionResult<{ userId: string }>> {
  try {
    assertOwner(actor);
  } catch (error) {
    if (forbidden(error)) {
      return fail("FORBIDDEN", "Apenas o dono pode redefinir senhas");
    }

    throw error;
  }

  const parsed = resetPasswordSchema.safeParse({ tempPassword });

  if (!parsed.success) {
    return fail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Senha inválida",
    );
  }

  const [updated] = await db
    .update(users)
    .set({
      passwordHash: await hashPassword(parsed.data.tempPassword),
      mustChangePassword: true,
    })
    .where(eq(users.barberId, barberId))
    .returning({ id: users.id });

  if (!updated) {
    return fail("NOT_FOUND", "Barbeiro sem login cadastrado");
  }

  return ok({ userId: updated.id });
}
