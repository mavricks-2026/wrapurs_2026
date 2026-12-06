import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("WrapUrs Storefront & Checkout Guards", () => {
  test("home and shop load cleanly without login and pass accessibility checks", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/WrapUrs/i);

    const a11yHome = await new AxeBuilder({ page }).analyze();
    expect(a11yHome.violations.filter((v) => v.impact === "critical")).toEqual([]);

    await page.goto("/shop");
    await expect(page.locator("main")).toBeVisible();
  });

  test("unauthenticated user is redirected to login only at /checkout", async ({ page }) => {
    await page.goto("/cart");
    await expect(page).toHaveURL(/\/cart/);

    await page.goto("/checkout");
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fcheckout|\/login/);
  });

  test("admin API endpoints reject unauthenticated requests", async ({ request }) => {
    const res = await request.get("/api/admin/coupons");
    expect([401, 403]).toContain(res.status());
  });
});
