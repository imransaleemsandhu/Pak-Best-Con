import type { OrderStatus } from "@/generated/prisma/enums";

/** Allowed order status transitions. Everything else is rejected. */
export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: ["REFUNDED"],
  REFUNDED: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

/** Stock is returned to inventory when an order is cancelled before it ships. */
export function restocksOn(from: OrderStatus, to: OrderStatus): boolean {
  return to === "CANCELLED" && (from === "PENDING" || from === "CONFIRMED" || from === "PROCESSING");
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

export const ORDER_STATUS_STEPS: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

export const PAYMENT_METHOD_LABEL = {
  COD: "Cash on delivery",
  BANK_TRANSFER: "Bank transfer",
  QUOTE: "Request a quotation",
} as const;

export const DELIVERY_METHOD_LABEL = {
  STANDARD: "Standard delivery",
  FREIGHT_QUOTE: "Bulk / freight delivery (quoted)",
} as const;
