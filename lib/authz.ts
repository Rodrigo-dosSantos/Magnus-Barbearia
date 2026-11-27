import { redirect } from "next/navigation";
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

  return {
    id: session.user.id,
    name: session.user.name ?? "",
    email: session.user.email ?? "",
    role: session.user.role,
    barberId: session.user.barberId,
    mustChangePassword: session.user.mustChangePassword,
  };
}

export async function requireSession(): Promise<SessionUser> {
  const user = await getSessionUser();

  if (!user) {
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
