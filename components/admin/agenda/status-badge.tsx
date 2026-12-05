import { Badge } from "@/components/ui/badge";
import type { AppointmentStatus } from "@/db/schema";

const labels: Record<
  AppointmentStatus,
  { label: string; tone: "accent" | "solid" | "muted" | "neutral" }
> = {
  PENDING: { label: "Pendente", tone: "accent" },
  CONFIRMED: { label: "Confirmado", tone: "solid" },
  CANCELED: { label: "Cancelado", tone: "neutral" },
  COMPLETED: { label: "Concluído", tone: "muted" },
  NO_SHOW: { label: "Não veio", tone: "neutral" },
  EXPIRED: { label: "Expirado", tone: "neutral" },
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const entry = labels[status];
  return <Badge tone={entry.tone}>{entry.label}</Badge>;
}
