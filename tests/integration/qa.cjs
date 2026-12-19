// Integration/UAT smoke checks: explicitly intended only for a disposable QA database.
// Never execute against production. This test creates fixtures and test accounts.
const assert = require("node:assert/strict");
const { randomBytes, scryptSync, createHmac, randomUUID } = require("node:crypto");
const { createClient } = require("../../prisma/client.cjs");
const base = new URL(process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000");
const database = new URL(process.env.DATABASE_URL || "");
if (process.env.QA_DISPOSABLE_DB !== "true" || !["localhost", "127.0.0.1"].includes(base.hostname) ||
    !["localhost", "127.0.0.1"].includes(database.hostname)) {
  throw new Error("Run only against a local disposable test DB and local website.");
}
const prisma = createClient();
const suffix = randomBytes(5).toString("hex");
const customer = `customer-${suffix}@qa.invalid`;
const admin = `admin-${suffix}@qa.invalid`;
const password = randomBytes(18).toString("hex");
const slug = `qa-product-${suffix}`;
const couponCode = `QA${suffix}`.toUpperCase();
const readyMade = { preset: "none", photo: { enabled: false }, text: { enabled: false }, music: { enabled: false }, notes: { enabled: false }, fields: [], optionGroups: [] };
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
async function patch(path, data, cookie) {
  return request(path, { method: "PATCH", headers: { "Content-Type": "application/json", Cookie: cookie }, body: JSON.stringify(data) });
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
    slug, title: "QA gift fixture", description: "Test only", priceInr: 500, status: "ACTIVE", isFeatured: true, customizationConfig: readyMade,
    images: { create: { url: "/images/products/heart-photo-lamp.jpg", isPrimary: true } },
  }});
  let customerCookie, adminCookie, orderId, orderNumber;
  const orderInput = {
    email: customer, method: "upi",
    address: { name: "QA Customer", mobile: "9999999999", line1: "Test address", city: "Chennai", state: "Tamil Nadu", pincode: "600001" },
  };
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
    orderNumber = result.order.orderNumber;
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
  await test("orders persist across sessions and are private; unpaid confirmation is blocked", async () => {
    const secondSession = await login(customer, password);
    const own = { headers: { Cookie: secondSession.cookie } };
    const other = { headers: { Cookie: adminCookie } };
    for (const path of ["/account", "/account/orders", `/account/orders/${orderId}`]) {
      const response = await request(path, own);
      assert.equal(response.status, 200);
      assert.ok((await response.text()).includes(orderNumber), path);
    }
    const list = await request("/account/orders", other);
    assert.equal(list.status, 200);
    assert.ok(!(await list.text()).includes(orderNumber));
    for (const path of [`/account/orders/${orderId}`, `/order/${orderId}`]) {
      const denied = await request(path, other);
      const body = await denied.text();
      assert.ok(!body.includes(orderNumber) && !body.includes("Test address"), path);
      assert.ok([404, 200].includes(denied.status), path); // streamed Next.js notFound can return 200
    }
    const guest = await request(`/order/${orderId}`);
    assert.ok([307, 308, 303].includes(guest.status));
    assert.match(guest.headers.get("location"), /\/login/);
    const pending = await request(`/order/${orderId}`, own);
    assert.ok([307, 308, 303].includes(pending.status));
    assert.match(pending.headers.get("location"), /\/account\/orders\//);
    const tracking = await request(`/account/orders/${orderId}`, own);
    assert.ok((await tracking.text()).includes("Payment pending"));
    // A disposable fixture simulates already-confirmed payment; no real gateway charge.
    await prisma.order.update({ where: { id: orderId }, data: { paid: true, razorpayPaymentId: "qa-fixture-confirmed" } });
    const confirmation = await request(`/order/${orderId}`, own);
    assert.equal(confirmation.status, 200);
    assert.ok((await confirmation.text()).includes(orderNumber));
    await prisma.order.update({ where: { id: orderId }, data: { paid: false, razorpayPaymentId: null } });
  });
  await test("failed multi-product checkout rolls back order, stock and coupon", async () => {
    await prisma.inventory.create({ data: { productId: product.id, sku: `QA-${suffix}-first`, quantity: 10 } });
    const second = await prisma.product.create({ data: {
      id: `zz-${suffix}`, slug: `qa-empty-${suffix}`, title: "QA out of stock fixture", description: "Test only",
      priceInr: 200, status: "ACTIVE", customizationConfig: readyMade,
      images: { create: { url: "/images/products/heart-photo-lamp.jpg", isPrimary: true } },
      inventory: { create: { sku: `QA-${suffix}-second`, quantity: 0 } },
    }});
    const before = await prisma.order.count();
    const beforeCoupon = await prisma.coupon.findUniqueOrThrow({ where: { code: couponCode } });
    await expectStatus(await json("/api/orders", {
      ...orderInput, couponCode, lines: [{ slug, qty: 2 }, { slug: second.slug, qty: 1 }],
    }, customerCookie), 400);
    assert.equal(await prisma.order.count(), before);
    assert.equal((await prisma.inventory.findUniqueOrThrow({ where: { productId: product.id } })).quantity, 10);
    assert.equal((await prisma.inventory.findUniqueOrThrow({ where: { productId: second.id } })).quantity, 0);
    assert.equal((await prisma.coupon.findUniqueOrThrow({ where: { code: couponCode } })).usedCount, beforeCoupon.usedCount);
    await expectStatus(await json("/api/orders", { ...orderInput, lines: [{ slug, qty: 6 }, { slug, qty: 6 }] }, customerCookie), 400);
    assert.equal((await prisma.inventory.findUniqueOrThrow({ where: { productId: product.id } })).quantity, 10);
  });
  await test("expired or exhausted coupons cannot silently change the payable price", async () => {
    await prisma.coupon.update({ where: { code: couponCode }, data: { usageLimit: 1 } });
    const before = await prisma.order.count();
    await expectStatus(await json("/api/orders", { ...orderInput, couponCode, lines: [{ slug, qty: 1 }] }, customerCookie), 400);
    assert.equal(await prisma.order.count(), before);
    await expectStatus(await json("/api/orders", { ...orderInput, couponCode: "NO-SUCH-COUPON", lines: [{ slug, qty: 1 }] }, customerCookie), 400);
  });
  await test("customer upload safely stores and serves a document; bad type rejected", async () => {
    const invalid = new FormData();
    invalid.set("file", new Blob(["QA text"], { type: "text/html" }), "invalid.png");
    await expectStatus(await request("/api/upload", { method: "POST", body: invalid }), 400);
    const form = new FormData();
    form.set("file", new Blob(["QA text"], { type: "text/plain" }), "qa.txt");
    const response = await request("/api/upload", { method: "POST", body: form });
    const uploadCookie = response.headers.getSetCookie()[0].split(";")[0];
    const result = await expectStatus(response, 200);
    assert.equal((await request(result.url)).status, 404);
    assert.equal((await request(result.url, { headers: { Cookie: customerCookie } })).status, 404);
    const stored = await prisma.uploadedFile.findUniqueOrThrow({ where: { filename: result.filename } });
    assert.equal(stored.size, 7);
    const media = await request(result.url, { headers: { Cookie: uploadCookie } });
    assert.equal(media.status, 200);
    assert.equal(media.headers.get("content-disposition"), "attachment");
    assert.equal(media.headers.get("x-content-type-options"), "nosniff");
    assert.equal(await media.text(), "QA text");
    const ranged = await request(result.url, { headers: { Range: "bytes=-4", Cookie: uploadCookie } });
    assert.equal(ranged.status, 206);
    assert.equal(await ranged.text(), "text");
    assert.equal((await request(result.url, { headers: { Range: "bytes=999-1000", Cookie: uploadCookie } })).status, 416);
    const uploadInput = { ...orderInput, lines: [{ slug, qty: 1, personalization: { photo: result.url } }] };
    await expectStatus(await json("/api/orders", uploadInput, adminCookie), 400);
    const claimed = await expectStatus(await json("/api/orders", uploadInput, customerCookie + "; " + uploadCookie), 201);
    await expectStatus(await patch(`/api/admin/orders/${claimed.order.id}`, { status: "CANCELLED" }, adminCookie), 200);
    assert.equal((await request(result.url, { headers: { Cookie: customerCookie } })).status, 200);
    assert.equal((await request(result.url, { headers: { Cookie: uploadCookie } })).status, 404);
  });
  await test("server validates destination, mobile, blocked PIN and expected payable amount", async () => {
    for (const change of [{ pincode: "bad" }, { mobile: "123" }])
      await expectStatus(await json("/api/orders", { ...orderInput, address: { ...orderInput.address, ...change }, lines: [{ slug, qty: 1 }] }, customerCookie), 400);
    await expectStatus(await json("/api/orders", { ...orderInput, expectedTotal: 1, lines: [{ slug, qty: 1 }] }, customerCookie), 400);
    await expectStatus(await json("/api/admin/settings", { delivery: { blockedPincodes: ["600001"], leadDays: 5, shippingNote: "QA" } }, adminCookie), 200);
    await expectStatus(await json("/api/orders", { ...orderInput, lines: [{ slug, qty: 1 }] }, customerCookie), 400);
    await expectStatus(await json("/api/admin/settings", { delivery: { blockedPincodes: [], leadDays: 5, shippingNote: "QA" } }, adminCookie), 200);
  });
  await test("saved addresses synchronize across sessions, cannot be edited by another customer", async () => {
    const route = "/api/account/addresses";
    await expectStatus(await request(route), 401);
    const created = await expectStatus(await json(route, { action: "add", address: orderInput.address }, customerCookie), 201);
    const id = created.addressId;
    assert.equal(created.addresses[0].state, "Tamil Nadu");
    const otherSession = await login(customer, password);
    const listed = await expectStatus(await request(route, { headers: { Cookie: otherSession.cookie } }), 200);
    assert.equal(listed.addresses[0].id, id);
    await expectStatus(await json(route, { action: "remove", id }, adminCookie), 404);
    await expectStatus(await json(route, { action: "update", id, address: { ...orderInput.address, state: "Kerala", city: "Kochi", pincode: "682001" } }, customerCookie), 200);
    const updated = await expectStatus(await request(route, { headers: { Cookie: customerCookie } }), 200);
    assert.equal(updated.addresses[0].state, "Kerala");
    const second = await expectStatus(await json(route, { action: "add", address: orderInput.address }, customerCookie), 201);
    const changed = await expectStatus(await json(route, { action: "default", id: second.addressId }, customerCookie), 200);
    assert.equal(changed.addresses[0].id, second.addressId);
    await expectStatus(await json(route, { action: "remove", id }, customerCookie), 200);
  });
  await test("authenticated admin category and product CRUD, archived catalogue and search visibility", async () => {
    const category = (await expectStatus(await json("/api/admin/categories", { name: "QA Category", slug: `qa-cat-${suffix}` }, adminCookie), 201)).category;
    const input = { title: "QA admin-edit fixture", slug: `qa-admin-${suffix}`, description: "QA admin test", priceInr: 800, status: "ACTIVE", categoryIds: [category.id], images: [{ url: "/images/products/heart-photo-lamp.jpg", isPrimary: true }], isFeatured: false, tags: ["qa-admin"] };
    await expectStatus(await json("/api/admin/products", { ...input, priceInr: -1 }, adminCookie), 400);
    const made = (await expectStatus(await json("/api/admin/products", input, adminCookie), 201)).product;
    const search = await request("/search?q=QA%20admin-edit");
    assert.equal(search.status, 200);
    assert.ok((await search.text()).includes(input.title));
    await expectStatus(await patch(`/api/admin/products/${made.id}`, { ...input, priceInr: 900 }, adminCookie), 200);
    assert.equal((await prisma.product.findUniqueOrThrow({ where: { id: made.id } })).priceInr, 900);
    await expectStatus(await patch(`/api/admin/products/${made.id}/status`, null, adminCookie), 400);
    await expectStatus(await patch(`/api/admin/products/${made.id}/status`, { status: "ARCHIVED" }, adminCookie), 200);
    assert.equal((await request(`/product/${input.slug}`)).status, 404);
    await expectStatus(await json("/api/orders", { ...orderInput, lines: [{ slug: input.slug, qty: 1 }] }, customerCookie), 400);
    await expectStatus(await request(`/api/admin/products/${made.id}`, { method: "DELETE", headers: { Cookie: adminCookie } }), 200);
    await expectStatus(await request(`/api/admin/categories/${category.id}`, { method: "DELETE", headers: { Cookie: adminCookie } }), 200);
  });
  await test("duplicate concurrent checkout reserves only one order; cancellation restores stock and coupon", async () => {
    const code = `RETRY${suffix}`.toUpperCase();
    await expectStatus(await json("/api/admin/coupons", { code, discountType: "FLAT", amount: 25 }, adminCookie), 201);
    const input = { ...orderInput, checkoutKey: randomUUID(), couponCode: code, lines: [{ slug, qty: 1 }] };
    const results = await Promise.all([json("/api/orders", input, customerCookie), json("/api/orders", input, customerCookie)]);
    const [a,b] = await Promise.all(results.map(res => expectStatus(res, 201)));
    assert.equal(a.order.id, b.order.id);
    assert.equal((await prisma.inventory.findUniqueOrThrow({ where: { productId: product.id } })).quantity, 9);
    assert.equal((await prisma.coupon.findUniqueOrThrow({ where: { code } })).usedCount, 1);
    await expectStatus(await patch(`/api/admin/orders/${a.order.id}`, null, adminCookie), 400);
    await expectStatus(await patch(`/api/admin/orders/${a.order.id}`, { status: "PROCESSING" }, adminCookie), 409);
    await expectStatus(await patch(`/api/admin/orders/${a.order.id}`, { status: "CANCELLED" }, adminCookie), 200);
    assert.equal((await prisma.inventory.findUniqueOrThrow({ where: { productId: product.id } })).quantity, 10);
    assert.equal((await prisma.coupon.findUniqueOrThrow({ where: { code } })).usedCount, 0);
    await expectStatus(await patch(`/api/admin/orders/${a.order.id}`, { status: "CANCELLED" }, adminCookie), 409);
    await expectStatus(await json("/api/payment/create", { orderId: a.order.id }, customerCookie), 409);
  });
  await test("signed capture webhook rejects bad signature, amount and duplicate payment; admin shipping and refund record", async () => {
    const row = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    const gatewayId = `order_qa_${suffix}`, paymentId = `pay_qa_${suffix}`;
    await prisma.order.update({ where: { id: orderId }, data: { razorpayOrderId: gatewayId } });
    const payload = { event: "payment.captured", payload: { payment: { entity: { id: paymentId, order_id: gatewayId, amount: row.amounts.total * 100, currency: "INR", status: "captured" } } } };
    const webhook = async (event, sign = true) => {
      const body = JSON.stringify(event);
      const signature = sign ? createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET).update(body).digest("hex") : "bad";
      return request("/api/payment/webhook", { method: "POST", headers: { "Content-Type": "application/json", "x-razorpay-signature": signature }, body });
    };
    await expectStatus(await json("/api/payment/create", { orderId }, adminCookie), 403);
    await expectStatus(await webhook(payload, false), 401);
    await expectStatus(await json("/api/payment/verify", { orderId, razorpayOrderId: gatewayId, paymentId, signature: "bad" }, customerCookie), 400);
    const wrong = structuredClone(payload); wrong.payload.payment.entity.amount = 1;
    await expectStatus(await webhook(wrong), 409);
    assert.equal((await prisma.order.findUniqueOrThrow({ where: { id: orderId } })).paid, false);
    await expectStatus(await webhook(payload), 200);
    await expectStatus(await webhook(payload), 200);
    assert.equal((await prisma.order.findUniqueOrThrow({ where: { id: orderId } })).razorpayPaymentId, paymentId);
    const mismatch = structuredClone(payload); mismatch.payload.payment.entity.id = "pay_other";
    await expectStatus(await webhook(mismatch), 409);
    await expectStatus(await patch(`/api/admin/orders/${orderId}`, { trackingUrl: "javascript:invalid" }, adminCookie), 400);
    await expectStatus(await patch(`/api/admin/orders/${orderId}`, { status: "SHIPPED" }, adminCookie), 200);
    await expectStatus(await patch(`/api/admin/orders/${orderId}`, { status: "DELIVERED" }, adminCookie), 200);
    await expectStatus(await patch(`/api/admin/orders/${orderId}`, { refundStatus: "REFUNDED" }, adminCookie), 400);
    await expectStatus(await patch(`/api/admin/orders/${orderId}`, { refundStatus: "REFUNDED", refundNotes: "QA simulated refund record (not a gateway refund)" }, adminCookie), 200);
  });
  await test("SEO sitemap, robots, product metadata and private-page headers", async () => {
    const robots = await request("/robots.txt");
    assert.equal(robots.status, 200);
    assert.match(await robots.text(), /Disallow: \/admin\//);
    const sitemap = await request("/sitemap.xml");
    const body = await sitemap.text();
    assert.equal(sitemap.status, 200);
    assert.ok(body.includes(`/product/${slug}`));
    assert.ok(!body.includes("/account/orders"));
    const page = await request(`/product/${slug}`);
    assert.match(await page.text(), /rel="canonical"/);
    assert.equal(page.headers.get("x-content-type-options"), "nosniff");
    assert.equal((await request("/login")).headers.get("x-robots-tag"), "noindex, nofollow");
  });
  await test("forged image bytes, empty upload and invalid review rating rejected", async () => {
    for (const file of [new Blob(["<html>fake image</html>"], { type: "image/png" }), new Blob([], { type: "image/png" })]) {
      const form = new FormData(); form.set("file", file, "bad.png");
      await expectStatus(await request("/api/upload", { method: "POST", body: form }), 400);
    }
    await expectStatus(await json("/api/reviews", { productSlug: slug, rating: 99, title: "QA review", body: "QA review contents", authorName: "QA Customer" }, customerCookie), 400);
  });
  await test("required personalization and unavailable options are validated on server", async () => {
    const p = await prisma.product.create({ data: {
      slug: `qa-personalized-${suffix}`, title: "QA personalized fixture", description: "QA", priceInr: 500, status: "ACTIVE",
      images: { create: { url: "/images/products/heart-photo-lamp.jpg", isPrimary: true } },
      customizationConfig: { ...readyMade, text: { enabled: true, required: true, maxLength: 24 }, optionGroups: [{ id: "size", name: "Size", required: true, style: "pills", options: [{ id: "s", label: "Small", priceDeltaInr: 10, inStock: true }, { id: "l", label: "Large", priceDeltaInr: 20, inStock: false }] }] },
    } });
    const input = { ...orderInput, lines: [{ slug: p.slug, qty: 1 }] };
    await expectStatus(await json("/api/orders", input, customerCookie), 400);
    const makeLine = label => ({ slug: p.slug, qty: 1, personalization: { name: "QA Name", selectedOptions: JSON.stringify([{ group: "Size", label }]) } });
    await expectStatus(await json("/api/orders", { ...input, lines: [makeLine("Large")] }, customerCookie), 400);
    const valid = await expectStatus(await json("/api/orders", { ...input, lines: [makeLine("Small")] }, customerCookie), 201);
    assert.equal((await prisma.orderItem.findFirstOrThrow({ where: { orderId: valid.order.id } })).unitPriceInr, 510);
  });
  await test("simultaneous purchases cannot oversell a final inventory unit", async () => {
    const scarce = await prisma.product.create({ data: {
      slug: `qa-scarce-${suffix}`, title: "QA limited stock fixture", description: "QA",
      priceInr: 500, status: "ACTIVE", customizationConfig: readyMade,
      images: { create: { url: "/images/products/heart-photo-lamp.jpg", isPrimary: true } },
      inventory: { create: { sku: `QA-SCARCE-${suffix}`, quantity: 1 } },
    } });
    const results = await Promise.all([customerCookie, adminCookie].map(cookie => json("/api/orders", {
      ...orderInput, checkoutKey: randomUUID(), lines: [{ slug: scarce.slug, qty: 1 }],
    }, cookie)));
    assert.deepEqual(results.map(res=>res.status).sort(), [201,400]);
    assert.equal((await prisma.inventory.findUniqueOrThrow({ where: { productId: scarce.id } })).quantity, 0);
  });
  await test("revoked DB administrator cannot use old session", async () => {
    await prisma.user.update({ where: { email: admin }, data: { role: "CUSTOMER" } });
    await expectStatus(await request("/api/admin/coupons", { headers: { Cookie: adminCookie } }), 403);
  });
  assert.ok(product.id);
  console.log(`Integration result: ${passed} checks passed`);
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
