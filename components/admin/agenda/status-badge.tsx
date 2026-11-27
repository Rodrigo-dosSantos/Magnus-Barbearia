import { Badge } from "@/components/ui/badge";
import type { AppointmentStatus } from "@/db/schema";

const labels: Record<
  AppointmentStatus,
  { label: string; tone: "gold" | "green" | "navy" | "neutral" }
> = {
  PENDING: { label: "Pendente", tone: "gold" },
  CONFIRMED: { label: "Confirmado", tone: "green" },
  CANCELED: { label: "Cancelado", tone: "neutral" },
  COMPLETED: { label: "Concluído", tone: "navy" },
  NO_SHOW: { label: "Não veio", tone: "neutral" },
  EXPIRED: { label: "Expirado", tone: "neutral" },
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const entry = labels[status];
  return <Badge tone={entry.tone}>{entry.label}</Badge>;
}
