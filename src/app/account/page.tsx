import { AccountDashboard } from "@/features/account";
import { listCustomerOrders } from "@/services/customer-orders.service";

export default async function AccountPage() {
  return <AccountDashboard orders={await listCustomerOrders("/account")} />;
}
