import { describe, expect, it } from "vitest";
import {
  assertTransition,
  InvalidTransitionError,
} from "@/lib/scheduling/transitions";
import type { AppointmentStatus } from "@/db/schema";

const statuses: AppointmentStatus[] = [
  "PENDING",
  "CONFIRMED",
  "CANCELED",
  "COMPLETED",
  "NO_SHOW",
  "EXPIRED",
];

const allowed = new Set([
  "PENDING>CONFIRMED",
  "PENDING>CANCELED",
  "PENDING>EXPIRED",
  "CONFIRMED>COMPLETED",
  "CONFIRMED>NO_SHOW",
  "CONFIRMED>CANCELED",
]);

describe("matriz de transições", () => {
  for (const from of statuses) {
    for (const to of statuses) {
      const key = `${from}>${to}`;
      const shouldPass = allowed.has(key);

      it(`${key} ${shouldPass ? "é permitida" : "é recusada"}`, () => {
        if (shouldPass) {
          expect(() => assertTransition(from, to)).not.toThrow();
        } else {
          expect(() => assertTransition(from, to)).toThrow(
            InvalidTransitionError,
          );
        }
      });
    }
  }
});
