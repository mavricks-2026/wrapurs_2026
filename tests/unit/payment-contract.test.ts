import { afterEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import { confirmCapturedPayment, hasValidWebhookSignature, matchesCapturedPayment, razorpayGateway, reuseRazorpayOrder } from "@/services/payment/razorpay";
import { matchesUploadContent } from "@/lib/upload-types";

const key = "fixture-only-secret";
const expected = { paymentId: "pay_qa", orderId: "order_qa", amount: 599, currency: "INR" };
const captured = { id: expected.paymentId, order_id: expected.orderId, amount: 59900, currency: "INR", status: "captured" };
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
describe("payment gateway contract (no real gateway calls)", () => {
  it("accepts the correct HMAC and rejects a changed payment/order/signature", () => {
    vi.stubEnv("RAZORPAY_KEY_ID", "qa-only"); vi.stubEnv("RAZORPAY_KEY_SECRET", key);
    const signature = createHmac("sha256", key).update("order_qa|pay_qa").digest("hex");
    expect(razorpayGateway.verify!({ ...expected, signature }).verified).toBe(true);
    expect(razorpayGateway.verify!({ ...expected, paymentId: "pay_wrong", signature }).verified).toBe(false);
    expect(razorpayGateway.verify!({ ...expected, signature: "not-valid" }).verified).toBe(false);
  });
  it("requires exact captured amount, currency, order and payment identity", () => {
    expect(matchesCapturedPayment(captured, expected)).toBe(true);
    for (const change of [{ status: "authorized" }, { status: "failed" }, { amount: 1 }, { currency: "USD" }, { order_id: "order_other" }, { id: "pay_other" }])
      expect(matchesCapturedPayment({ ...captured, ...change }, expected)).toBe(false);
  });
  it("fetches the actual provider payment and fails safely on outages", async () => {
    vi.stubEnv("RAZORPAY_KEY_ID", "qa-only"); vi.stubEnv("RAZORPAY_KEY_SECRET", key);
    const fetch = vi.fn().mockResolvedValueOnce(Response.json(captured)).mockResolvedValueOnce(Response.json({ ...captured, status: "authorized" })).mockResolvedValueOnce(new Response("", { status: 503 }));
    vi.stubGlobal("fetch", fetch);
    await expect(confirmCapturedPayment(expected)).resolves.toBe(true);
    await expect(confirmCapturedPayment(expected)).resolves.toBe(false);
    await expect(confirmCapturedPayment(expected)).rejects.toThrow("could not be confirmed");
    expect(fetch.mock.calls[0][0]).toMatch(/\/payments\/pay_qa$/);
  });
  it("creates server-priced gateway orders and rejects a mismatched provider response", async () => {
    vi.stubEnv("RAZORPAY_KEY_ID", "qa-only"); vi.stubEnv("RAZORPAY_KEY_SECRET", key);
    const fetch = vi.fn().mockResolvedValueOnce(Response.json({ id: "order_qa", currency: "INR", amount: 59900 })).mockResolvedValueOnce(Response.json({ id: "order_qa", currency: "INR", amount: 1 }));
    vi.stubGlobal("fetch", fetch);
    await expect(razorpayGateway.createOrder({ amount: 599, currency: "INR", method: "upi" })).resolves.toMatchObject({ orderId: "order_qa", amount: 599 });
    expect(JSON.parse(fetch.mock.calls[0][1].body).amount).toBe(59900);
    await expect(razorpayGateway.createOrder({ amount: 599, currency: "INR", method: "upi" })).rejects.toThrow("unexpected");
    expect(reuseRazorpayOrder("order_qa", 599, "INR")).toMatchObject({ orderId: "order_qa", amount: 599 });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it("verifies raw webhook bytes and rejects altered events", () => {
    const raw = '{"event":"payment.captured"}';
    const signature = createHmac("sha256", key).update(raw).digest("hex");
    expect(hasValidWebhookSignature(raw, signature, key)).toBe(true);
    expect(hasValidWebhookSignature(raw + "\n", signature, key)).toBe(false);
    expect(hasValidWebhookSignature(raw, signature, "")).toBe(false);
  });
});
describe("file-content validation", () => {
  it("checks actual PNG magic and rejects disguised HTML", () => {
    const png = Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82]);
    expect(matchesUploadContent(".png", png)).toBe(true);
    expect(matchesUploadContent(".png", new TextEncoder().encode("<html>"))).toBe(false);
    expect(matchesUploadContent(".pdf", new TextEncoder().encode("%PDF-1.7"))).toBe(true);
    expect(matchesUploadContent(".txt", Uint8Array.from([0,255]))).toBe(false);
  });
});
