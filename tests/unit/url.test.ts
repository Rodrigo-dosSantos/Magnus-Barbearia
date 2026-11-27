import { describe, expect, it } from "vitest";
import { httpUrlSchema } from "@/lib/validation/url";

describe("URL http(s)", () => {
  it("aceita https e http", () => {
    expect(httpUrlSchema.safeParse("https://instagram.com/magnus").success).toBe(true);
    expect(httpUrlSchema.safeParse("http://example.com").success).toBe(true);
  });

  it("rejeita javascript: e outros esquemas", () => {
    expect(httpUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
    expect(httpUrlSchema.safeParse("data:text/html,oi").success).toBe(false);
  });
});
