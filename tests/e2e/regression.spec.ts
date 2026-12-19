import { expect, test } from "@playwright/test";

test("public routes fit the viewport without horizontal overflow", async ({ page }) => {
  for (const path of ["/", "/shop", "/search?q=QA", "/cart", "/wishlist", "/login", "/register", "/faq", "/contact"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator("#main")).toBeVisible();
    const { viewport, documentWidth } = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      documentWidth: document.documentElement.scrollWidth,
    }));
    expect(documentWidth, path).toBeLessThanOrEqual(viewport + 1);
  }
});

test("malformed public API JSON returns 400 rather than 500", async ({ request }) => {
  for (const endpoint of ["/api/coupons/validate", "/api/reviews", "/api/auth/register"]) {
    const result = await request.post(endpoint, { data: "null", headers: { "Content-Type": "application/json" } });
    expect(result.status(), endpoint).toBe(400);
  }
});

test("customer-only and admin APIs require authentication", async ({ request }) => {
  for (const path of ["/api/orders", "/api/payment/create", "/api/payment/verify", "/api/admin/upload", "/api/account/addresses"]) {
    const response = await request.post(path, { data: {} });
    expect([401, 403], path).toContain(response.status());
  }
});

test("unknown product and unknown route return 404", async ({ page }) => {
  for (const path of ["/product/qa-nonexistent-test", "/qa-nonexistent-test"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
  }
});

test("SEO endpoints and repeated query parameters remain valid", async ({ request }) => {
  for (const path of ["/robots.txt", "/sitemap.xml", "/search?q=a&q=b", "/shop?tag=a&tag=b"]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
  }
  const page = await request.get("/login");
  expect(page.headers()["x-robots-tag"]).toBe("noindex, nofollow");
});
