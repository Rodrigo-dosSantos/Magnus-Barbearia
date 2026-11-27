import { addMinutes } from "date-fns";
import { fromZonedTime } from "date-fns-tz";
import type { AvailabilityInput, Slot } from "./types";

const MINUTE = 60_000;

export function overlaps(
  a: { start: Date; end: Date },
  b: { start: Date; end: Date },
): boolean {
  return a.start < b.end && a.end > b.start;
}

function weekdayOf(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

function normalizeTime(value: string): string {
  const [hours, minutes] = value.split(":");
  return `${hours.padStart(2, "0")}:${minutes.padStart(2, "0")}:00`;
}

export function getAvailableSlots({
  windows,
  busy,
  serviceDurationMin,
  date,
  now,
  settings,
}: AvailabilityInput): Slot[] {
  if (serviceDurationMin <= 0 || settings.slotGridMinutes <= 0) {
    return [];
  }

  const weekday = weekdayOf(date);
  const dayWindows = windows.filter((window) => window.weekday === weekday);

  if (dayWindows.length === 0) {
    return [];
  }

  const earliestStart = new Date(now.getTime() + settings.minLeadMinutes * MINUTE);
  const latestStart = new Date(
    now.getTime() + settings.horizonDays * 24 * 60 * MINUTE,
  );

  const slots: Slot[] = [];

  for (const window of dayWindows) {
    const opensAt = fromZonedTime(
      `${date}T${normalizeTime(window.opensAt)}`,
      settings.timezone,
    );
    const closesAt = fromZonedTime(
      `${date}T${normalizeTime(window.closesAt)}`,
      settings.timezone,
    );

    if (closesAt <= opensAt) {
      continue;
    }

    let start = opensAt;
    let end = addMinutes(start, serviceDurationMin);

    while (end <= closesAt) {
      const inRange = start >= earliestStart && start <= latestStart;
      const free = !busy.some((interval) =>
        overlaps({ start, end }, interval),
      );

      if (inRange && free) {
        slots.push({
          start: start.toISOString(),
          end: end.toISOString(),
        });
      }

      start = addMinutes(start, settings.slotGridMinutes);
      end = addMinutes(start, serviceDurationMin);
    }
  }

  return slots;
}
