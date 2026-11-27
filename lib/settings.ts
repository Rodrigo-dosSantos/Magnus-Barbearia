import { eq, sql as drizzleSql } from "drizzle-orm";
import { db } from "@/db";
import {
  businessHours as businessHoursTable,
  services,
  settings as settingsTable,
} from "@/db/schema";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import {
  normalizeTime,
  settingsInputSchema,
  windowsSchema,
  type SettingsInput,
  type WindowInput,
} from "@/lib/validation/settings";

export type Settings = typeof settingsTable.$inferSelect;
export type BusinessHour = typeof businessHoursTable.$inferSelect;

export const DEFAULT_SETTINGS: Settings = {
  id: 1,
  timezone: "America/Sao_Paulo",
  horizonDays: 30,
  minLeadMinutes: 60,
  slotGridMinutes: 30,
  pendingExpiryHours: 24,
  shopWhatsappE164: "+5554991571521",
  instagramUrl: "https://www.instagram.com/magnus._barbearia/",
  addressLine: "Rua do Canto, 251 — Cidade Nova, Caxias do Sul-RS",
  mapsUrl: "",
  updatedAt: new Date(0),
};

export async function getSettings(): Promise<Settings> {
  const [row] = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.id, 1))
    .limit(1);

  return row ?? DEFAULT_SETTINGS;
}

export async function updateSettings(
  input: SettingsInput,
): Promise<ActionResult<Settings>> {
  const parsed = settingsInputSchema.safeParse(input);

  if (!parsed.success) {
    return fail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Dados inválidos",
    );
  }

  const now = new Date();

  const [row] = await db
    .insert(settingsTable)
    .values({ id: 1, ...parsed.data, updatedAt: now })
    .onConflictDoUpdate({
      target: settingsTable.id,
      set: { ...parsed.data, updatedAt: now },
    })
    .returning();

  return ok(row);
}

export async function getBusinessHours(): Promise<BusinessHour[]> {
  return db
    .select()
    .from(businessHoursTable)
    .orderBy(businessHoursTable.weekday, businessHoursTable.opensAt);
}

export async function replaceBusinessHours(
  windows: WindowInput[],
): Promise<ActionResult<BusinessHour[]>> {
  const parsed = windowsSchema.safeParse(windows);

  if (!parsed.success) {
    return fail(
      "VALIDATION",
      parsed.error.issues[0]?.message ?? "Funcionamento inválido",
    );
  }

  const rows = parsed.data
    .map((window) => ({
      weekday: window.weekday,
      opensAt: normalizeTime(window.opensAt),
      closesAt: normalizeTime(window.closesAt),
      active: true,
    }))
    .sort(
      (a, b) =>
        a.weekday - b.weekday || a.opensAt.localeCompare(b.opensAt),
    );

  const inserted = await db.transaction(async (tx) => {
    await tx.delete(businessHoursTable);
    return tx.insert(businessHoursTable).values(rows).returning();
  });

  return ok(
    inserted.sort(
      (a, b) =>
        a.weekday - b.weekday || a.opensAt.localeCompare(b.opensAt),
    ),
  );
}

export async function hasBookableServices(): Promise<boolean> {
  const rows = await db
    .select({ count: drizzleSql<number>`count(*)::int` })
    .from(services)
    .where(eq(services.active, true));

  return (rows[0]?.count ?? 0) > 0;
}
