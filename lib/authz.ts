import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { auth } from "./auth";
import {
  assertBarberScope,
  assertOwner,
  type SessionUser,
} from "./authz-guards";

export { ForbiddenError, assertBarberScope, assertOwner } from "./authz-guards";
export type { SessionUser } from "./authz-guards";

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();

  if (!session?.user?.id) {
    return null;
  }

  // Lê o usuário do banco a cada requisição: desativar um barbeiro ou mudar
  // papel/escopo invalida o acesso imediatamente, sem esperar o JWT expirar.
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);

  if (!user || !user.active) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    barberId: user.barberId,
    mustChangePassword: user.mustChangePassword,
  };
}

export async function requireSession(): Promise<SessionUser> {
  const user = await getSessionUser();

  if (!user || (user.role === "BARBER" && !user.barberId)) {
    redirect("/login");
  }

  return user;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await requireSession();

  if (user.mustChangePassword) {
    redirect("/admin/conta");
  }

  return user;
}

export async function requireOwner(): Promise<SessionUser> {
  const user = await requireUser();
  assertOwner(user);
  return user;
}

export async function requireBarberScope(
  barberId: string,
): Promise<SessionUser> {
  const user = await requireUser();
  assertBarberScope(user, barberId);
  return user;
}
