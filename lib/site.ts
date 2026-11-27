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
