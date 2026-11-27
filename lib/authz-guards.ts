import type { Role } from "@/db/schema";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  barberId: string | null;
  mustChangePassword: boolean;
};

export class ForbiddenError extends Error {
  constructor(message = "Acesso restrito") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export function assertOwner(user: Pick<SessionUser, "role">): void {
  if (user.role !== "OWNER") {
    throw new ForbiddenError("Apenas o dono pode fazer isso");
  }
}

export function assertBarberScope(
  user: Pick<SessionUser, "role" | "barberId">,
  barberId: string,
): void {
  if (user.role === "OWNER") {
    return;
  }

  if (
    user.role !== "BARBER" ||
    !user.barberId ||
    user.barberId !== barberId
  ) {
    throw new ForbiddenError("Você só pode acessar a própria agenda");
  }
}
