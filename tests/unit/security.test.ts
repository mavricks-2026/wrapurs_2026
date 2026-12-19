import { beforeEach, describe, expect, it, vi } from "vitest";
import { randomBytes, scryptSync } from "node:crypto";
import { resolveUploadType, mediaResponseType } from "@/lib/upload-types";
import { razorpayGateway } from "@/services/payment/razorpay";

const db = vi.hoisted(() => ({ findUnique: vi.fn(), create: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: db } }));
import { verifyCredentials, createUser } from "@/services/auth/user-store";

describe("credential regression", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ENABLE_LOCAL_DEMO", "true");
  });
  it("never logs in the public demo account or missing admin in production", async () => {
    db.findUnique.mockResolvedValue(null);
    expect(await verifyCredentials("priya.sharma@example.com", "not-a-password")).toBeNull();
    expect(await verifyCredentials("admin@invalid.test", "not-a-password")).toBeNull();
  });
  it("requires the exact stored administrator password", async () => {
    const salt = randomBytes(16).toString("hex");
    const password = "QA-only-new-password-13579";
    db.findUnique.mockResolvedValue({
      id: "qa-admin", email: "admin@invalid.test", name: "Admin", role: "ADMIN",
      passwordHash: salt + ":" + scryptSync(password, salt, 64).toString("hex"),
      createdAt: new Date(),
    });
    expect(await verifyCredentials("admin@invalid.test", password)).toMatchObject({ role: "ADMIN" });
    expect(await verifyCredentials("admin@invalid.test", password.toUpperCase())).toBeNull();
    expect(await verifyCredentials("admin@invalid.test", password + " ")).toBeNull();
    expect(await verifyCredentials("admin@invalid.test", "wrong")).toBeNull();
  });
  it("fails closed when the database is offline", async () => {
    db.findUnique.mockRejectedValue(new Error("offline"));
    expect(await verifyCredentials("admin@invalid.test", "wrong")).toBeNull();
    await expect(createUser({ name: "QA", email: "user@invalid.test", password: "qa-secret" })).rejects.toThrow("offline");
  });
  it("creates customers only", async () => {
    db.findUnique.mockResolvedValue(null);
    db.create.mockResolvedValue({ id: "x", name: "QA", email: "user@invalid.test", role: "CUSTOMER", createdAt: new Date() });
    vi.stubEnv("ADMIN_EMAILS", "user@invalid.test");
    expect(await createUser({ name: "QA", email: "user@invalid.test", password: "qa-secret" })).toMatchObject({ role: "CUSTOMER" });
    expect(db.create.mock.calls[0][0].data.role).toBe("CUSTOMER");
  });
});

describe("upload type validation", () => {
  it("rejects unsafe extensions and MIME mismatches", () => {
    expect(resolveUploadType(".html", "image/png")).toBeNull();
    expect(resolveUploadType(".png", "text/html")).toBeNull();
    expect(resolveUploadType(".svg", "text/html")).toBeNull();
  });
  it("accepts compatible browser file types and forces SVG/documents to download", () => {
    expect(resolveUploadType(".png", "image/png")).toEqual({ kind: "image", mimeType: "image/png" });
    expect(resolveUploadType(".mp3", "application/octet-stream")?.kind).toBe("audio");
    expect(mediaResponseType(".svg", "image/svg+xml").inline).toBe(false);
    expect(mediaResponseType(".pdf", "application/pdf").inline).toBe(false);
    expect(mediaResponseType(".html", "text/html")).toEqual({ inline: false, contentType: "application/octet-stream" });
  });
});

describe("production payment safety", () => {
  it("does not simulate a payment without gateway credentials in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("RAZORPAY_KEY_ID", "");
    vi.stubEnv("RAZORPAY_KEY_SECRET", "");
    vi.stubEnv("NEXT_PUBLIC_RAZORPAY_KEY_ID", "");
    await expect(razorpayGateway.createOrder({ amount: 100, currency: "INR", method: "upi", receipt: "qa" })).rejects.toThrow("not configured");
    expect(razorpayGateway.verify!({ orderId: "order_mock_qa", paymentId: "qa", signature: "" }).verified).toBe(false);
    vi.unstubAllEnvs();
  });
});

import { safeCallbackPath } from "@/lib/callback-path";
describe("sign-in callback validation", () => {
  it("allows local and same-origin paths only", () => {
    expect(safeCallbackPath("/checkout?step=1")).toBe("/checkout?step=1");
    expect(safeCallbackPath("https://wrapurs.test/checkout", "https://wrapurs.test")).toBe("/checkout");
    for (const value of ["https://external.invalid", "//external.invalid", "javascript:invalid", "/\\external.invalid"])
      expect(safeCallbackPath(value, "https://wrapurs.test")).toBe("/account");
  });
});
