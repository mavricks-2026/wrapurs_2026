import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";

test("customer shops, saves a gift, keeps cart and signs in at checkout", async ({ page, request, baseURL }) => {
  // The API integration suite seeds this explicitly disposable fixture.
  test.skip(process.env.QA_DISPOSABLE_DB !== "true" || !baseURL ||
    !["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname), "Disposable local QA only");
  const email = `browser-${randomUUID()}@qa.invalid`;
  const password = randomUUID() + "-qa";
  const register = await request.post("/api/auth/register", { data: { name: "QA Browser Customer", email, password } });
  expect(register.status()).toBe(201);

  await page.goto("/shop");
  const card = page.locator("article").filter({ has: page.getByRole("heading", { name: "QA gift fixture" }) }).first();
  await expect(card).toBeVisible();
  const productLink = card.getByRole("link", { name: "QA gift fixture" }).first();
  const productPath = await productLink.getAttribute("href");
  expect(productPath).toMatch(/^\/product\//);
  await card.getByRole("button", { name: "Add QA gift fixture to wishlist" }).click();
  await expect(card.getByRole("button", { name: "Remove QA gift fixture from wishlist" })).toBeVisible();
  await card.getByRole("button", { name: "Add QA gift fixture to cart" }).click();

  await page.goto("/wishlist");
  await expect(page.getByText("QA gift fixture", { exact: true }).first()).toBeVisible();
  await page.goto(productPath!);
  await expect(page.getByRole("heading", { name: "QA gift fixture" }).first()).toBeVisible();
  await page.goto("/cart");
  await expect(page.getByText("QA gift fixture", { exact: true }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByText("QA gift fixture", { exact: true }).first()).toBeVisible();

  await page.getByRole("link", { name: "Proceed to Checkout" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/checkout/, { timeout: 15000 });
  await expect(page.getByText("QA gift fixture", { exact: true }).first()).toBeVisible();
  // No real payment is attempted.
});
