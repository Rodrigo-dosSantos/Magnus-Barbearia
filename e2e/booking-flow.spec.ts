import "dotenv/config";
import { addDays } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import postgres from "postgres";
import { expect, test } from "@playwright/test";

const TZ = "America/Sao_Paulo";
const ownerEmail = process.env.OWNER_EMAIL ?? "gabriel@magnus.local";
const ownerPassword =
  process.env.OWNER_PASSWORD ?? "senha-temporaria-123";

let clientName = "";
let bookingDate = "";

function nextOpenDate(): string {
  for (let offset = 2; offset <= 12; offset += 1) {
    const date = formatInTimeZone(addDays(new Date(), offset), TZ, "yyyy-MM-dd");
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();

    if (weekday >= 2 && weekday <= 6) {
      return date;
    }
  }

  throw new Error("Nenhum dia útil encontrado para o teste");
}

test.describe.configure({ mode: "serial" });

test("cliente reserva pelo site e recebe a mensagem do WhatsApp", async ({
  page,
}) => {
  clientName = `Cliente E2E ${Date.now()}`;
  bookingDate = nextOpenDate();
  const phone = `+55549${String(Date.now()).slice(-8)}`;

  await page.goto("/agendar");

  await page.getByRole("button", { name: /Corte/ }).first().click();
  await page
    .getByRole("button")
    .filter({ hasNotText: "Voltar" })
    .first()
    .click();

  await page.locator("#booking-date").fill(bookingDate);

  const firstSlot = page
    .getByRole("button", { name: /^\d{2}:\d{2}$/ })
    .first();
  await expect(firstSlot).toBeVisible();
  await firstSlot.click();

  await page.locator("#booking-name").fill(clientName);
  await page.locator("#booking-phone").fill(phone);
  await page.getByRole("button", { name: "Continuar" }).click();

  await page.getByRole("button", { name: "Confirmar reserva" }).click();

  await expect(page).toHaveURL(/\/agendar\/confirmacao\//);
  await expect(
    page.getByRole("heading", { name: /Aguardando confirmação/ }),
  ).toBeVisible();

  const whatsapp = page.getByRole("link", { name: "Enviar no WhatsApp" });
  await expect(whatsapp).toBeVisible();
  await expect(whatsapp).toHaveAttribute(
    "href",
    /api\.whatsapp\.com\/send\?phone=\d+&text=/,
  );

  const href = await whatsapp.getAttribute("href");
  const message = new URL(href ?? "").searchParams.get("text");

  expect(message).toContain(clientName);
  expect(message).toContain("Corte");
  expect(message).toContain("Aguardo sua confirmação");
});

test("barbeiro confirma o pedido no painel e cancela na agenda", async ({
  page,
}) => {
  const sql = postgres(process.env.DATABASE_URL ?? "", {
    prepare: false,
    max: 1,
  });

  await sql`DELETE FROM rate_limits WHERE key LIKE 'login:%'`;

  await page.goto("/login");
  await page.getByLabel("E-mail").fill(ownerEmail);
  await page.getByLabel("Senha").fill(ownerPassword);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/admin$/);

  const pendingCard = page
    .locator("div")
    .filter({ hasText: clientName })
    .filter({ has: page.getByRole("button", { name: "Confirmar" }) })
    .last();

  await expect(pendingCard).toBeVisible();
  await pendingCard.getByRole("button", { name: "Confirmar" }).click();
  await expect(pendingCard).toHaveCount(0);

  await page.goto(`/admin/agenda?date=${bookingDate}`);

  const agendaCard = page.locator("article").filter({ hasText: clientName });
  await expect(agendaCard).toBeVisible();

  await agendaCard.getByRole("button", { name: "Cancelar" }).click();
  await expect(agendaCard).toHaveCount(0);

  await sql.end();
});

test("cron exige o segredo e responde com a varredura", async ({ request }) => {
  const unauthorized = await request.get("/api/cron/expire");
  expect(unauthorized.status()).toBe(401);

  const authorized = await request.get("/api/cron/expire", {
    headers: {
      authorization: `Bearer ${process.env.CRON_SECRET ?? "dev-cron-secret"}`,
    },
  });

  expect(authorized.status()).toBe(200);
  const body = (await authorized.json()) as { expired: number };
  expect(typeof body.expired).toBe("number");
});
