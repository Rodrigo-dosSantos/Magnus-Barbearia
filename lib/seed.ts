import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  barbers,
  businessHours,
  settings,
  users,
} from "@/db/schema";
import { hashPassword } from "@/lib/password";

export type SeedOptions = {
  email: string;
  password: string;
  shopWhatsapp?: string;
};

export type SeedResult = {
  email: string;
  created: boolean;
};

export async function seedCore(options: SeedOptions): Promise<SeedResult> {
  const email = options.email.trim().toLowerCase();
  const shopWhatsapp = options.shopWhatsapp ?? "+5554991571521";

  if (!email || !options.password) {
    throw new Error("E-mail e senha do dono são obrigatórios");
  }

  const [barber] = await db
    .insert(barbers)
    .values({
      name: "Gabriel Nunes",
      slug: "gabriel",
      whatsappE164: shopWhatsapp,
      bio: "Barbeiro e dono da Magnus.",
      active: true,
      displayOrder: 0,
    })
    .onConflictDoUpdate({
      target: barbers.slug,
      set: {
        name: "Gabriel Nunes",
        whatsappE164: shopWhatsapp,
        active: true,
      },
    })
    .returning();

  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  let created = false;

  if (!existingUser) {
    const [linkedOwner] = await db
      .select()
      .from(users)
      .where(eq(users.barberId, barber.id))
      .limit(1);

    if (linkedOwner) {
      throw new Error(
        `Já existe um dono vinculado a este barbeiro (${linkedOwner.email}). Use o mesmo e-mail ou redefina a senha.`,
      );
    }
  }

  if (existingUser) {
    // Nunca sobrescreve a senha em um seed repetido: use scripts/reset-password.ts.
    await db
      .update(users)
      .set({
        name: "Gabriel Nunes",
        role: "OWNER",
        barberId: barber.id,
        active: true,
      })
      .where(eq(users.id, existingUser.id));
  } else {
    await db.insert(users).values({
      name: "Gabriel Nunes",
      email,
      passwordHash: await hashPassword(options.password),
      role: "OWNER",
      barberId: barber.id,
      mustChangePassword: false,
      active: true,
    });
    created = true;
  }

  await db.insert(settings).values({ id: 1 }).onConflictDoNothing();

  const existingHours = await db.select().from(businessHours).limit(1);

  if (existingHours.length === 0) {
    const windows = [2, 3, 4, 5, 6].flatMap((weekday) => [
      { weekday, opensAt: "09:00:00", closesAt: "12:00:00", active: true },
      { weekday, opensAt: "13:00:00", closesAt: "19:00:00", active: true },
    ]);

    await db.insert(businessHours).values(windows);
  }

  return { email, created };
}
