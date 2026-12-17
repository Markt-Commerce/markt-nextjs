export type OrderStatus =
  | 'pending_payment'
  | 'ready_for_delivery'
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'returned'
  | 'failed';

// The real API's OrderItem is deliberately thin — no product name/image
// inline. Showing those requires a separate GET /products/{id} per item
// (done on the order detail page; skipped on the list page as N+1-per-row).
export interface OrderItem {
  product_id: string;
  quantity: number;
  price: number;
  variant_id?: number;
  seller_id?: number;
  status?: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  /** Inline product card (newer API responses). */
  product?: { id: string; name: string; image_url?: string | null } | null;
}

/** GET /orders/seller — one line of one order, from the seller's side. */
export interface SellerOrderItem {
  id: number;
  order_id: string;
  price: number;
  quantity: number;
  status: string;
  created_at: string;
  product?: { id: string; name: string; image_url?: string | null } | null;
  order?: { id: string; order_number: string; created_at: string; buyer?: { buyername?: string; username?: string } | null } | null;
}

/** Mobile utils/orderStatus — "Ongoing" vs "Completed". */
export const ACTIVE_ORDER_STATUSES = ['pending_payment', 'pending', 'processing', 'ready_for_delivery', 'shipped', 'in_transit'];
export function isActiveOrder(status?: string | null) {
  return ACTIVE_ORDER_STATUSES.includes(String(status ?? '').toLowerCase());
}

const STATUS_WORDS: Record<string, string> = {
  pending_payment: 'Awaiting payment',
  payment_failed: 'Payment failed',
  out_for_delivery: 'Out for delivery',
  ready_for_delivery: 'Ready for delivery',
  partially_refunded: 'Partially refunded',
  partially_fulfilled: 'Partially fulfilled',
  awaiting_substitution_decision: 'Awaiting your decision',
};

/** Mobile utils/formatStatus — sentence case, with plain-English overrides. */
export function formatStatus(value?: string | null): string {
  const key = String(value ?? '').trim().toLowerCase();
  if (!key) return '';
  if (STATUS_WORDS[key]) return STATUS_WORDS[key];
  const spaced = key.replace(/[_-]+/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export type StatusTone = 'positive' | 'attention' | 'negative' | 'neutral';
export function statusTone(value?: string | null): StatusTone {
  const key = String(value ?? '').toLowerCase();
  if (!key) return 'neutral';
  if (/deliver|complet|fulfil|paid|success|accept|active|open/.test(key)) return /fail|not|un/.test(key) ? 'negative' : 'positive';
  if (/cancel|fail|reject|refund|expire|dispute/.test(key)) return 'negative';
  if (/pending|await|process|hold|substitut/.test(key)) return 'attention';
  return 'neutral';
}

export interface BuyerOrder {
  id: string;
  order_number: string;
  cart_id: number;
  payment_method: string;
  status: OrderStatus;
  items: OrderItem[];
  shipping_address?: Record<string, unknown>;
  subtotal: number;
  customer_note?: string;
  created_at: string;
  /** Placed by a Markt Business account (stamped when ordered). */
  is_business?: boolean;
  /** A completed payment exists. Under payment-at-handover an order sits at
   * ready_for_delivery whether or not it's been paid, so this is what tells
   * "Pay now" apart from "already paid, awaiting delivery". */
  paid?: boolean;
}

export interface Order extends BuyerOrder {
  seller_id?: number;
  buyer_id?: number;
  shipping_fee: number;
  tax: number;
  discount: number;
  total: number;
}

export interface Tracking {
  order_id: string;
  order_number?: string | null;
  status: string;
  timeline: Record<string, unknown>[];
  shipping_address?: Record<string, unknown> | null;
}

export function orderTotal(order: BuyerOrder | Order): number {
  return 'total' in order && order.total !== undefined ? order.total : order.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
}

export function orderTotalItems(order: BuyerOrder): number {
  return order.items.reduce((sum, item) => sum + item.quantity, 0);
}
