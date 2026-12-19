import { OrdersList } from "@/features/account";
import { listCustomerOrders } from "@/services/customer-orders.service";

export default async function AccountOrdersPage() {
  return <OrdersList orders={await listCustomerOrders("/account/orders")} />;
}
