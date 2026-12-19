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
  await card.getByRole("button", { name: "Add to Cart: QA gift fixture" }).click();

  await page.goto("/search?q=QA%20gift%20fixture");
  await expect(page.getByRole("heading", { name: "QA gift fixture" }).first()).toBeVisible();
  await page.goto("/wishlist");
  await expect(page.getByText("QA gift fixture", { exact: true }).first()).toBeVisible();
  await page.goto(productPath!);
  await expect(page.getByRole("heading", { name: "QA gift fixture" }).first()).toBeVisible();
  await page.goto("/cart");
  await expect(page.getByText("QA gift fixture", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Increase quantity of QA gift fixture" }).click();
  await expect(page.getByText("2 Keepsakes", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Decrease quantity of QA gift fixture" }).click();
  await page.getByRole("textbox", { name: "Coupon code" }).fill("NO-SUCH-COUPON");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(page.getByText("Invalid coupon code.", { exact: false }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByText("QA gift fixture", { exact: true }).first()).toBeVisible();

  await page.getByRole("link", { name: "Proceed to Checkout" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/checkout/, { timeout: 15000 });
  await expect(page.getByText("QA gift fixture", { exact: true }).first()).toBeVisible();
  await page.getByLabel("Full Name").fill("QA Browser Customer");
  await page.getByLabel("10-Digit Mobile").fill("9999999999");
  await page.getByLabel("Pincode").fill("600001");
  await page.getByLabel("City", { exact: false }).fill("Chennai");
  await page.getByLabel("State / Union Territory").fill("Tamil Nadu");
  await page.getByLabel("Flat, House no., Building, Company, Apartment").fill("QA only");
  await page.getByRole("button", { name: "Save and Deliver Here" }).click();
  await expect(page.getByText("Chennai, Tamil Nadu", { exact: false }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByText("Chennai, Tamil Nadu", { exact: false }).first()).toBeVisible();
  // Persist this authenticated customer's order using server-side pricing.
  // Payment remains pending; no real gateway is contacted.
  const placed = await page.request.post("/api/orders", { data: {
    email, method: "upi",
    address: { name: "QA Browser Customer", mobile: "9999999999", line1: "QA only", city: "Chennai", state: "Tamil Nadu", pincode: "600001" },
    lines: [{ slug: productPath!.split("/").pop(), qty: 1 }],
  } });
  expect(placed.status()).toBe(201);
  const { order } = await placed.json();
  // A new page has no need for the previous browser's localStorage order.
  await page.goto("/account/orders");
  await expect(page.getByText(`#${order.orderNumber}`, { exact: false }).first()).toBeVisible();
  await page.goto(`/order/${order.id}`);
  await expect(page).toHaveURL(new RegExp(`/account/orders/${order.id}$`));
  await expect(page.getByText("Payment pending", { exact: false })).toBeVisible();
});
