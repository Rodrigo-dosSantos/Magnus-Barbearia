import "dotenv/config";
import { eq } from "drizzle-orm";
import { db, sql } from "../db/index";
import { barbers, businessHours, settings, users } from "../db/schema";
import { hashPassword } from "../lib/password";

const email = (process.env.OWNER_EMAIL ?? "").trim().toLowerCase();
const password = process.env.OWNER_PASSWORD ?? "";

if (!email || !password) {
  throw new Error("OWNER_EMAIL e OWNER_PASSWORD são obrigatórios no seed");
}

const shopWhatsapp = process.env.SHOP_WHATSAPP ?? "+5554991571521";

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

const passwordHash = await hashPassword(password);

await db
  .insert(users)
  .values({
    name: "Gabriel Nunes",
    email,
    passwordHash,
    role: "OWNER",
    barberId: barber.id,
    mustChangePassword: false,
    active: true,
  })
  .onConflictDoUpdate({
    target: users.email,
    set: {
      name: "Gabriel Nunes",
      passwordHash,
      role: "OWNER",
      barberId: barber.id,
      mustChangePassword: false,
      active: true,
    },
  });

await db.insert(settings).values({ id: 1 }).onConflictDoNothing();

const existingHours = await db.select().from(businessHours).limit(1);

if (existingHours.length === 0) {
  const windows = [2, 3, 4, 5, 6].flatMap((weekday) => [
    { weekday, opensAt: "09:00:00", closesAt: "12:00:00", active: true },
    { weekday, opensAt: "13:00:00", closesAt: "19:00:00", active: true },
  ]);

  await db.insert(businessHours).values(windows);
}

const [owner] = await db
  .select()
  .from(users)
  .where(eq(users.email, email))
  .limit(1);

console.log(`Seed concluído. Dono: ${owner.email} (${owner.role}).`);

await sql.end();
