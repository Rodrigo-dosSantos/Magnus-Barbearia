import { describe, expect, it } from "vitest";
import {
  assertBarberScope,
  assertOwner,
  ForbiddenError,
} from "@/lib/authz-guards";

const owner = { role: "OWNER" as const, barberId: null };
const barber = { role: "BARBER" as const, barberId: "barber-1" };

describe("guardas de autorização", () => {
  it("dono passa em requireOwner", () => {
    expect(() => assertOwner(owner)).not.toThrow();
  });

  it("barbeiro em requireOwner lança ForbiddenError", () => {
    expect(() => assertOwner(barber)).toThrow(ForbiddenError);
  });

  it("barbeiro acessa o próprio escopo", () => {
    expect(() => assertBarberScope(barber, "barber-1")).not.toThrow();
  });

  it("barbeiro não acessa o escopo de outro", () => {
    expect(() => assertBarberScope(barber, "barber-2")).toThrow(
      ForbiddenError,
    );
  });

  it("dono acessa qualquer escopo", () => {
    expect(() => assertBarberScope(owner, "barber-2")).not.toThrow();
  });

  it("barbeiro sem vínculo não acessa escopo algum", () => {
    expect(() =>
      assertBarberScope({ role: "BARBER", barberId: null }, "barber-1"),
    ).toThrow(ForbiddenError);
  });
});
