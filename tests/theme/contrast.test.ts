import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/color";

/**
 * Contrato da paleta "Paleta de cores.md".
 *
 * A paleta e 100% escura (preto + preto-quente + dois marrons + dourado),
 * entao o texto claro vem de uma rampa neutra derivada do dourado da marca.
 */
const INK_950 = "#000000"; // 26%
const INK_900 = "#040200"; // 50%
const BRONZE_700 = "#5E492B"; // 3%
const BRONZE_600 = "#654421"; // 8%
const GOLD = "#AE7C3B"; // 13%

const PARCHMENT_100 = "#ECE0CC";
const PARCHMENT_400 = "#A8967A";
const DANGER = "#E08A6B";

describe("contraste da paleta", () => {
  it("dourado sobre as superficies escuras passa AA", () => {
    expect(contrastRatio(GOLD, INK_950)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(GOLD, INK_900)).toBeGreaterThanOrEqual(4.5);
  });

  it("texto escuro sobre o dourado passa AA (CTA)", () => {
    expect(contrastRatio(INK_950, GOLD)).toBeGreaterThanOrEqual(4.5);
  });

  it("texto claro sobre o dourado reprova — CTA precisa de texto escuro", () => {
    expect(contrastRatio(PARCHMENT_100, GOLD)).toBeLessThan(4.5);
  });

  it("rampa de texto passa AA sobre o preto", () => {
    expect(contrastRatio(PARCHMENT_100, INK_950)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(PARCHMENT_400, INK_950)).toBeGreaterThanOrEqual(4.5);
  });

  it("estado de erro passa AA sobre o preto", () => {
    expect(contrastRatio(DANGER, INK_950)).toBeGreaterThanOrEqual(4.5);
  });

  it("marrons sao linha e fundo, nao texto", () => {
    expect(contrastRatio(BRONZE_700, INK_950)).toBeLessThan(4.5);
    expect(contrastRatio(BRONZE_600, INK_950)).toBeLessThan(4.5);
  });
});
