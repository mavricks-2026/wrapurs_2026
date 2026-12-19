// Integration/UAT smoke checks: explicitly intended only for a disposable QA database.
// Never execute against production. This test creates fixtures and test accounts.
const assert = require("node:assert/strict");
const { randomBytes, scryptSync } = require("node:crypto");
const { PrismaClient } = require("@prisma/client");
const base = new URL(process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000");
const database = new URL(process.env.DATABASE_URL || "");
if (process.env.QA_DISPOSABLE_DB !== "true" || !["localhost", "127.0.0.1"].includes(base.hostname) ||
    !["localhost", "127.0.0.1"].includes(database.hostname)) {
  throw new Error("Run only against a local disposable test DB and local website.");
}
const prisma = new PrismaClient();
const suffix = randomBytes(5).toString("hex");
const customer = `customer-${suffix}@qa.invalid`;
const admin = `admin-${suffix}@qa.invalid`;
const password = randomBytes(18).toString("hex");
const slug = `qa-product-${suffix}`;
const couponCode = `QA${suffix}`.toUpperCase();
let passed = 0;
async function test(name, fn) {
  await fn();
  passed++;
  console.log("PASS", name);
}
async function request(path, options = {}) {
  return fetch(new URL(path, base), { redirect: "manual", ...options });
}
async function json(path, data, cookie) {
  return request(path, { method: "POST", headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(data) });
}
async function expectStatus(res, status) {
  const body = await res.text();
  assert.equal(res.status, status, body.slice(0, 300));
  return body ? JSON.parse(body) : null;
}
async function login(email, password) {
  const jar = new Map();
  function capture(res) {
    for (const item of res.headers.getSetCookie()) {
      const first = item.split(";")[0], i = first.indexOf("=");
      jar.set(first.slice(0, i), first.slice(i+1));
    }
  }
  const cookie = () => [...jar.entries()].map(([k,v]) => k+"="+v).join("; ");
  const csrf = await request("/api/auth/csrf");
  capture(csrf);
  const { csrfToken } = await expectStatus(csrf, 200);
  const res = await request("/api/auth/callback/credentials", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: cookie() },
    body: new URLSearchParams({ email, password, csrfToken, callbackUrl: base.origin + "/account" }),
  });
  capture(res);
  const session = await request("/api/auth/session", { headers: { Cookie: cookie() } });
  return { session: await expectStatus(session, 200), cookie: cookie() };
}
async function main() {
  const product = await prisma.product.create({ data: {
    slug, title: "QA gift fixture", description: "Test only", priceInr: 500, status: "ACTIVE", isFeatured: true,
    images: { create: { url: "/images/products/heart-photo-lamp.jpg", isPrimary: true } },
  }});
  let customerCookie, adminCookie, orderId;
  await test("database registration and unique email", async () => {
    const user = await expectStatus(await json("/api/auth/register", { name: "QA Customer", email: customer, password }), 201);
    assert.equal(user.user.role, "CUSTOMER");
    const row = await prisma.user.findUniqueOrThrow({ where: { email: customer } });
    assert.ok(row.passwordHash && !row.passwordHash.includes(password));
    await expectStatus(await json("/api/auth/register", { name: "QA Customer", email: customer, password }), 409);
  });
  await test("correct credentials, incorrect credentials and admin boundary", async () => {
    const bad = await login(customer, "incorrect");
    assert.ok(!bad.session?.user);
    const good = await login(customer, password);
    assert.equal(good.session.user.role, "CUSTOMER");
    customerCookie = good.cookie;
    await expectStatus(await request("/api/admin/coupons", { headers: { Cookie: customerCookie } }), 403);
  });
  await test("persisted administrator can access admin API", async () => {
    const salt = randomBytes(16).toString("hex");
    await prisma.user.create({ data: { email: admin, name: "QA Admin", role: "ADMIN",
      passwordHash: salt+":"+scryptSync(password,salt,64).toString("hex") } });
    const good = await login(admin, password);
    assert.equal(good.session.user.role, "ADMIN");
    adminCookie = good.cookie;
    await expectStatus(await request("/api/admin/coupons", { headers: { Cookie: adminCookie } }), 200);
  });
  await test("admin coupon creation and customer validation", async () => {
    await expectStatus(await json("/api/admin/coupons", { code: couponCode, discountType: "FLAT", amount: 50 }, adminCookie), 201);
    const result = await expectStatus(await json("/api/coupons/validate", { code: couponCode, subtotal: 500 }), 200);
    assert.equal(result.valid, true);
    assert.equal(result.discountInr, 50);
  });
  await test("server recomputes order price and ignores submitted paid/price", async () => {
    const input = { email: customer, method: "upi", paid: true, total: 1, couponCode,
      address: { name: "QA Customer", mobile: "9999999999", line1: "Test address", city: "Chennai", state: "Tamil Nadu", pincode: "600001" },
      lines: [{ slug, qty: 1, unitPriceInr: 1 }] };
    const result = await expectStatus(await json("/api/orders", input, customerCookie), 201);
    orderId = result.order.id;
    const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
    assert.equal(order.paid, false);
    assert.equal(order.email, customer);
    assert.equal(order.items[0].unitPriceInr, 500);
    assert.equal(order.amounts.coupon, 50);
    assert.ok(order.amounts.total > 1);
    await expectStatus(await json("/api/orders", { ...input, lines: [{ slug, qty: -1 }] }, customerCookie), 400);
  });
  await test("unconfigured production payments fail closed; order stays unpaid", async () => {
    await expectStatus(await json("/api/payment/create", { orderId }, customerCookie), 502);
    assert.equal((await prisma.order.findUniqueOrThrow({ where: { id: orderId } })).paid, false);
  });
  await test("customer upload safely stores and serves a document; bad type rejected", async () => {
    const invalid = new FormData();
    invalid.set("file", new Blob(["QA text"], { type: "text/html" }), "invalid.png");
    await expectStatus(await request("/api/upload", { method: "POST", body: invalid }), 400);
    const form = new FormData();
    form.set("file", new Blob(["QA text"], { type: "text/plain" }), "qa.txt");
    const result = await expectStatus(await request("/api/upload", { method: "POST", body: form }), 200);
    const stored = await prisma.uploadedFile.findUniqueOrThrow({ where: { filename: result.filename } });
    assert.equal(stored.size, 7);
    const media = await request(result.url);
    assert.equal(media.status, 200);
    assert.equal(media.headers.get("content-disposition"), "attachment");
    assert.equal(media.headers.get("x-content-type-options"), "nosniff");
    assert.equal(await media.text(), "QA text");
    const ranged = await request(result.url, { headers: { Range: "bytes=-4" } });
    assert.equal(ranged.status, 206);
    assert.equal(await ranged.text(), "text");
    assert.equal((await request(result.url, { headers: { Range: "bytes=999-1000" } })).status, 416);
  });
  await test("revoked DB administrator cannot use old session", async () => {
    await prisma.user.update({ where: { email: admin }, data: { role: "CUSTOMER" } });
    await expectStatus(await request("/api/admin/coupons", { headers: { Cookie: adminCookie } }), 403);
  });
  assert.ok(product.id);
  console.log(`Integration result: ${passed} checks passed`);
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
