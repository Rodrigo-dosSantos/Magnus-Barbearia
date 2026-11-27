import type { AppointmentStatus } from "@/db/schema";

const ALLOWED: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELED", "EXPIRED"],
  CONFIRMED: ["COMPLETED", "NO_SHOW", "CANCELED"],
  CANCELED: [],
  COMPLETED: [],
  NO_SHOW: [],
  EXPIRED: [],
};

export class InvalidTransitionError extends Error {
  constructor(from: AppointmentStatus, to: AppointmentStatus) {
    super(`Não é possível mudar de ${from} para ${to}`);
    this.name = "InvalidTransitionError";
  }
}

export function assertTransition(
  from: AppointmentStatus,
  to: AppointmentStatus,
): void {
  if (!ALLOWED[from].includes(to)) {
    throw new InvalidTransitionError(from, to);
  }
}
