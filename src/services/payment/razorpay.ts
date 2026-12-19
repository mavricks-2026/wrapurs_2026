/**
 * payment/razorpay.ts — Razorpay gateway (UPI, Cards, Net Banking, Wallets).
 *
 * SERVER-ONLY: uses the secret key. Two modes:
 *  • live — `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` are set → real REST calls.
 *  • mock — no keys → deterministic mock orders so the flow works locally.
 *
 * Docs: https://razorpay.com/docs/api/orders/
 */

import { createHmac, timingSafeEqual, randomUUID } from "node:crypto";
import type {
  CreatePaymentInput,
  CreatePaymentResult,
  PaymentGateway,
  VerifyPaymentInput,
  VerifyPaymentResult,
} from "./types";

const RAZORPAY_API = "https://api.razorpay.com/v1";

function credentials() {
  const keyId = process.env.RAZORPAY_KEY_ID ?? process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  return { keyId, keySecret, configured: Boolean(keyId && keySecret) };
}

/** Convert rupees → the smallest unit (paise) Razorpay expects. */
export function toPaise(amount: number) {
  const paise = Math.round(amount * 100);
  if (!Number.isSafeInteger(paise) || paise < 100) throw new Error("Invalid payment amount.");
  return paise;
}

export function matchesCapturedPayment(raw: unknown, expected: { paymentId: string; orderId: string; amount: number; currency: string }): boolean {
  if (!raw || typeof raw !== "object") return false;
  const p = raw as Record<string, unknown>;
  return p.id === expected.paymentId && p.order_id === expected.orderId &&
    p.status === "captured" && p.amount === toPaise(expected.amount) &&
    p.currency === expected.currency;
}

export function hasValidWebhookSignature(body: string, signature: string, secret: string): boolean {
  if (!secret || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(body).digest();
  const received = Buffer.from(signature, "hex");
  return received.length === expected.length && timingSafeEqual(expected, received);
}

/** The checkout signature alone does not establish capture or the exact amount. */
export async function confirmCapturedPayment(input: { paymentId: string; orderId: string; amount: number; currency: string }) {
  const { keyId, keySecret, configured } = credentials();
  if (!configured) return process.env.NODE_ENV !== "production" && input.orderId.startsWith("order_mock_");
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch(`${RAZORPAY_API}/payments/${encodeURIComponent(input.paymentId)}`, {
    headers: { Authorization: `Basic ${auth}` },
    cache: "no-store", signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error("Payment status could not be confirmed. Please check your order before retrying.");
  return matchesCapturedPayment(await res.json(), input);
}

export function reuseRazorpayOrder(orderId: string, amount: number, currency: string): CreatePaymentResult {
  const { keyId, configured } = credentials();
  if (orderId.startsWith("order_mock_")) {
    if (process.env.NODE_ENV === "production") throw new Error("Mock payments are not available.");
    return { provider: "razorpay", mode: "mock", orderId, amount, currency };
  }
  if (!configured) throw new Error("Online payment is not configured.");
  return { provider: "razorpay", mode: "live", orderId, amount, currency, keyId };
}

async function createOrder(input: CreatePaymentInput): Promise<CreatePaymentResult> {
  const { keyId, keySecret, configured } = credentials();

  // ── Mock mode ────────────────────────────────────────────────────────────
  if (!configured && process.env.NODE_ENV === "production") {
    throw new Error("Online payment is not configured.");
  }
  if (!configured) {
    return {
      provider: "razorpay",
      mode: "mock",
      orderId: `order_mock_${randomUUID().replace(/-/g, "").slice(0, 16)}`,
      amount: input.amount,
      currency: input.currency,
    };
  }

  // ── Live mode ────────────────────────────────────────────────────────────
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch(`${RAZORPAY_API}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      amount: toPaise(input.amount),
      currency: input.currency,
      receipt: input.receipt,
      notes: { method: input.method, ...input.notes },
    }),
    // Never cache a payment mutation.
    cache: "no-store", signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    throw new Error("Payment gateway could not create an order. Please try again.");
  }

  const data = (await res.json()) as { id: string; amount: number; currency: string };
  if (typeof data.id !== "string" || !data.id.startsWith("order_") ||
      data.amount !== toPaise(input.amount) || data.currency !== input.currency)
    throw new Error("Payment gateway returned an unexpected order. Please contact support.");
  return {
    provider: "razorpay",
    mode: "live",
    orderId: data.id,
    amount: data.amount / 100,
    currency: data.currency,
    keyId,
  };
}

function verify(input: VerifyPaymentInput): VerifyPaymentResult {
  const { keySecret, configured } = credentials();

  // In mock mode, accept the mock order ids so local QA can complete a flow.
  if (!configured && process.env.NODE_ENV === "production") {
    return { verified: false, reason: "Online payment is not configured." };
  }
  if (!configured) {
    return {
      verified: input.orderId.startsWith("order_mock_"),
      reason: input.orderId.startsWith("order_mock_")
        ? undefined
        : "Mock verification only accepts mock order ids.",
    };
  }

  const expected = createHmac("sha256", keySecret as string)
    .update(`${input.orderId}|${input.paymentId}`)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(input.signature ?? "", "utf8");
  const verified = a.length === b.length && timingSafeEqual(a, b);
  return { verified, reason: verified ? undefined : "Signature mismatch." };
}

export const razorpayGateway: PaymentGateway = {
  id: "razorpay",
  label: "Razorpay",
  createOrder,
  verify,
};
