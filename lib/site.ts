export const weekdayNames = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
] as const;

export const weekdayShort = [
  "Dom",
  "Seg",
  "Ter",
  "Qua",
  "Qui",
  "Sex",
  "Sáb",
] as const;

export function formatPrice(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  return rest === 0 ? `${hours}h` : `${hours}h${rest}`;
}

export function formatClock(value: string): string {
  return value.slice(0, 5);
}

type HourWindow = { weekday: number; opensAt: string; closesAt: string };

export function dayWindowsLabel(windows: HourWindow[]): string {
  if (windows.length === 0) {
    return "Fechado";
  }

  return windows
    .map(
      (window) =>
        `${formatClock(window.opensAt)}–${formatClock(window.closesAt)}`,
    )
    .join(" · ");
}

export function openDaysLabel(hours: HourWindow[]): string {
  const days = [...new Set(hours.map((hour) => hour.weekday))].sort();

  if (days.length === 0) {
    return "Fechado";
  }

  return days.map((day) => weekdayShort[day]).join(", ");
}

export type ServiceKind = "INDIVIDUAL" | "COMBO";

export type ServiceGroup<T> = {
  kind: ServiceKind;
  label: string;
  items: T[];
};

const serviceKindLabels: Record<ServiceKind, string> = {
  INDIVIDUAL: "Individual",
  COMBO: "Combo",
};

const serviceKindOrder: ServiceKind[] = ["INDIVIDUAL", "COMBO"];

export function groupServicesByKind<
  T extends { name: string; kind: ServiceKind },
>(services: T[]): ServiceGroup<T>[] {
  return serviceKindOrder
    .map((kind) => ({
      kind,
      label: serviceKindLabels[kind],
      items: services
        .filter((service) => service.kind === kind)
        .sort((a, b) =>
          a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }),
        ),
    }))
    .filter((group) => group.items.length > 0);
}
