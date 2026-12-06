import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { CheckoutView } from "@/features/checkout";

export const metadata: Metadata = {
  title: "Secure Checkout",
  description:
    "Complete your WrapUrs order — choose a delivery address and pay securely with UPI, card, net banking or Cash on Delivery.",
};

/**
 * Checkout page. Requires a signed-in user (middleware redirects to /login,
 * with a server-side check here as defence in depth) while keeping storefront
 * browsing open without login.
 */
export default async function CheckoutPage() {
  const session = await auth();
  if (!session?.user?.email) {
    redirect("/login?callbackUrl=/checkout");
  }

  const demoPayments = !(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  return (
    <CheckoutView
      demoPayments={demoPayments}
      user={{
        name: session.user.name ?? "WrapUrs Member",
        email: session.user.email,
      }}
    />
  );
}
