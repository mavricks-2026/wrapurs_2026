import type { PaymentMethodId } from "@/config/payments";

export type OrderStatus = "placed" | "processing" | "shipped" | "delivered" | "cancelled";

export type OrderItem = {
  id: string;
  title: string;
  slug: string;
  image: string;
  price: number;
  qty: number;
  variant?: string;
  personalization?: Record<string, string>;
};

export type OrderAddress = {
  name: string;
  mobile: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  type: string;
};

export type OrderPayment = {
  method: PaymentMethodId;
  label: string;
  provider: string;
  /** true once money is captured (UPI/Card/NetBanking); false for COD */
  paid: boolean;
  amount: number;
  reference?: string;
};

export type OrderAmounts = {
  mrp: number;
  discount: number;
  coupon: number;
  couponCode?: string;
  delivery: number;
  codFee: number;
  total: number;
};

export type Order = {
  id: string;
  orderNumber: string;
  createdAt: string;
  email: string;
  status: OrderStatus;
  items: OrderItem[];
  address: OrderAddress;
  payment: OrderPayment;
  amounts: OrderAmounts;
};
