import { describe, expect, it } from "vitest";
import { serializeJsonLd } from "@/lib/json-ld";

describe("serialização do JSON-LD", () => {
  it("escapa tags para não quebrar o script", () => {
    const result = serializeJsonLd({
      name: "</script><script>alert(1)</script>",
      address: "Rua A & B",
    });

    expect(result).not.toContain("</script>");
    expect(result).not.toContain("<script>");
    expect(result).toContain("\\u003c/script\\u003e");
    expect(result).toContain("\\u0026");
  });
});
