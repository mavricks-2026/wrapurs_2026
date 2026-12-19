import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("WrapUrs Storefront & Checkout Guards", () => {
  test("home and shop load cleanly without login and run accessibility checks", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/WrapUrs/i);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);

    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500); // allow entrance fades to settle before measuring contrast
    const a11yHome = await new AxeBuilder({ page }).analyze();
    expect(a11yHome.violations.filter((v) => v.impact === "critical")).toEqual([]);

    await page.goto("/shop");
    await expect(page.locator("main")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
    const a11yShop = await new AxeBuilder({ page }).analyze();
    expect(a11yShop.violations.filter(v => v.impact === "critical")).toEqual([]);
    console.log("Accessibility review:", JSON.stringify([...a11yHome.violations, ...a11yShop.violations].filter(v=>v.impact === "serious").map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, targets: v.nodes.map(node => node.target) }))));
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
