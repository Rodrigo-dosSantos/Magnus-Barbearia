"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { signOut } from "@/lib/auth";
import { requireSession } from "@/lib/authz";
import { hashPassword, verifyPassword } from "@/lib/password";

export type PasswordState = { error?: string };

export async function changePasswordAction(
  _previous: PasswordState,
  formData: FormData,
): Promise<PasswordState> {
  const session = await requireSession();
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");

  if (next.length < 10) {
    return { error: "A nova senha precisa ter pelo menos 10 caracteres." };
  }

  if (next !== confirmation) {
    return { error: "A confirmação não confere com a nova senha." };
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, session.id))
    .limit(1);

  if (!user) {
    return { error: "Usuário não encontrado." };
  }

  const valid = await verifyPassword(current, user.passwordHash);

  if (!valid) {
    return { error: "Senha atual incorreta." };
  }

  await db
    .update(users)
    .set({
      passwordHash: await hashPassword(next),
      mustChangePassword: false,
    })
    .where(eq(users.id, user.id));

  await signOut({ redirectTo: "/login" });

  return {};
}
