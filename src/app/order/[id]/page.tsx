import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { OrderConfirmationView } from "@/features/checkout";
import { getCustomerOrder } from "@/services/customer-orders.service";

export const metadata: Metadata = {
  title: "Order Confirmation",
  description: "Your WrapUrs order is placed — review the delivery timeline and package details.",
};

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getCustomerOrder(id, `/order/${id}`);
  if (!order) notFound();
  if ((!order.payment.paid && order.payment.method !== "cod") || order.status === "cancelled")
    redirect(`/account/orders/${id}`);
  return <OrderConfirmationView order={order} />;
}
