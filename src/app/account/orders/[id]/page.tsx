import { notFound } from "next/navigation";
import { OrderTracking } from "@/features/account";
import { getCustomerOrder } from "@/services/customer-orders.service";

export default async function AccountOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getCustomerOrder(id, `/account/orders/${id}`);
  if (!order) notFound();
  return <OrderTracking order={order} />;
}
