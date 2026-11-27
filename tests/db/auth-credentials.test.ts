import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  authenticateCredentials,
  clientIpFromHeaders,
} from "@/lib/auth-credentials";
import { hashPassword } from "@/lib/password";
import { resetDb, sql } from "./helpers";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await sql.end();
});

async function seedUser(email: string, password: string): Promise<void> {
  await sql`
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('Teste', ${email}, ${await hashPassword(password)}, 'OWNER')
  `;
}

describe("autenticação de credenciais", () => {
  it("aceita a senha correta antes do limite", async () => {
    const email = "login-ok@test.local";
    await seedUser(email, "senha-correta-123");

    const user = await authenticateCredentials(
      { email, password: "senha-correta-123" },
      new Headers({ "x-real-ip": "198.51.100.1" }),
    );

    expect(user?.email).toBe(email);
  });

  it("bloqueia a sexta tentativa mesmo com a senha correta", async () => {
    const email = "login-bloqueio@test.local";
    await seedUser(email, "senha-correta-123");
    const headers = new Headers({ "x-real-ip": "198.51.100.2" });

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const result = await authenticateCredentials(
        { email, password: "senha-errada" },
        headers,
      );
      expect(result).toBeNull();
    }

    const sixth = await authenticateCredentials(
      { email, password: "senha-correta-123" },
      headers,
    );

    expect(sixth).toBeNull();
  });

  it("isola o limite por endereço IP", async () => {
    const email = "login-ip@test.local";
    await seedUser(email, "senha-correta-123");

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await authenticateCredentials(
        { email, password: "senha-errada" },
        new Headers({ "x-real-ip": "198.51.100.3" }),
      );
    }

    const otherIp = await authenticateCredentials(
      { email, password: "senha-correta-123" },
      new Headers({ "x-real-ip": "198.51.100.4" }),
    );

    expect(otherIp?.email).toBe(email);
  });

  it("recusa usuário inativo", async () => {
    const email = "login-inativo@test.local";
    await seedUser(email, "senha-correta-123");
    await sql`UPDATE users SET active = false WHERE email = ${email}`;

    const user = await authenticateCredentials(
      { email, password: "senha-correta-123" },
      new Headers({ "x-real-ip": "198.51.100.5" }),
    );

    expect(user).toBeNull();
  });
});

describe("extração do IP", () => {
  it("prioriza x-real-ip", () => {
    expect(
      clientIpFromHeaders(
        new Headers({
          "x-real-ip": "203.0.113.9",
          "x-forwarded-for": "10.0.0.1, 10.0.0.2",
        }),
      ),
    ).toBe("203.0.113.9");
  });

  it("usa o primeiro hop de x-forwarded-for como fallback", () => {
    expect(
      clientIpFromHeaders(
        new Headers({ "x-forwarded-for": "203.0.113.8, 10.0.0.1" }),
      ),
    ).toBe("203.0.113.8");
  });
});
