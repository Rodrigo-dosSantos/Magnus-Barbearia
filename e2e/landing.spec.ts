import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("landing apresenta a barbearia e passa no axe", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/Magnus Barbearia/);
  await expect(
    page.getByRole("heading", { level: 1, name: /mais que um corte/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: /cadeira reservada/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Agendar horário" }),
  ).toBeVisible();
  await expect(
    page.locator("header").getByRole("link", { name: "Agendar", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Onde estamos" }),
  ).toBeVisible();
  await expect(page.getByText("Rua do Canto, 251").first()).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Instagram/i }).first(),
  ).toHaveAttribute("href", /instagram\.com/);

  const jsonLd = await page
    .locator('script[type="application/ld+json"]')
    .first()
    .textContent();
  expect(jsonLd).toContain("HairSalon");
  expect(jsonLd).toContain("Magnus Barbearia");

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(results.violations).toEqual([]);
});

test("landing não rola horizontalmente no celular", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );

  expect(overflow).toBeLessThanOrEqual(1);
});
