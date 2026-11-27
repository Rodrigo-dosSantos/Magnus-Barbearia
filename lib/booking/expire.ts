import { and, eq, lte, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { appointments } from "@/db/schema";

export type Transaction = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

export async function expireStalePending(
  tx: Transaction,
  barberId: string | null,
  now: Date,
): Promise<number> {
  const conditions: SQL[] = [
    eq(appointments.status, "PENDING"),
    lte(appointments.expiresAt, now),
  ];

  if (barberId) {
    conditions.push(eq(appointments.barberId, barberId));
  }

  const rows = await tx
    .update(appointments)
    .set({ status: "EXPIRED" })
    .where(and(...conditions))
    .returning({ id: appointments.id });

  return rows.length;
}
