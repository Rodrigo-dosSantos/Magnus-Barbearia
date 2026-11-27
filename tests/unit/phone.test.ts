import { describe, expect, it } from "vitest";
import { formatPhoneBR, maskPhone, normalizePhoneBR } from "@/lib/phone";

describe("normalização de telefone brasileiro", () => {
  it("normaliza número só com dígitos", () => {
    expect(normalizePhoneBR("54999157152")).toBe("+5554999157152");
  });

  it("normaliza número formatado", () => {
    expect(normalizePhoneBR("(54) 99915-7152")).toBe("+5554999157152");
  });

  it("normaliza número com DDI e espaços", () => {
    expect(normalizePhoneBR("+55 54 99915-7152")).toBe("+5554999157152");
  });

  it("remove zero de operadora antes do DDI", () => {
    expect(normalizePhoneBR("05554999157152")).toBe("+5554999157152");
  });

  it("rejeita número curto demais", () => {
    expect(normalizePhoneBR("99915-7152")).toBeNull();
  });

  it("rejeita DDD inválido", () => {
    expect(normalizePhoneBR("00999157152")).toBeNull();
  });

  it("rejeita fixo sem o nono dígito", () => {
    expect(normalizePhoneBR("5433334444")).toBeNull();
  });

  it("formata para exibição", () => {
    expect(formatPhoneBR("+5554999157152")).toBe("(54) 99915-7152");
  });

  it("mascara o meio do número", () => {
    expect(maskPhone("+5554999157152")).toBe("(54) 9****-7152");
  });
});
