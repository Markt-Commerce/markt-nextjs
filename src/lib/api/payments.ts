import 'server-only';
import { apiFetch } from './client';
import type { PaymentList } from '@/lib/types/payment';

export async function listPayments(cookie: string | undefined): Promise<PaymentList> {
  return apiFetch<PaymentList>('/payments/', { cookie, cache: 'no-store' });
}

// The real /payments/initialize response schema isn't documented in the
// OpenAPI spec (200 OK, no content schema) — this is a best-effort shape
// based on Paystack's own convention (an authorization_url to redirect to).
// Unverified end-to-end: no test Paystack credentials available while
// building this.
export interface PaymentInitializeResponse {
  authorization_url?: string;
  reference?: string;
  [key: string]: unknown;
}

export async function initializePayment(orderId: string, cookie: string | undefined): Promise<PaymentInitializeResponse> {
  return apiFetch<PaymentInitializeResponse>('/payments/initialize', {
    method: 'POST',
    cookie,
    body: { order_id: orderId },
  });
}

// Public payment configuration -- lets this build adapt to whichever server it
// points at: "escrow" (charge at checkout) or "handover" (place the order and
// pay at the door, which is the model Paystack approved for the live account).
export interface PaymentConfig {
  payment_mode: 'escrow' | 'handover' | string;
  payment_at_handover: boolean;
  currency: string;
  paystack_public_key?: string;
}

export async function getPaymentConfig(cookie: string | undefined): Promise<PaymentConfig> {
  return apiFetch<PaymentConfig>('/payments/config', { cookie, cache: 'no-store' });
}

// Start the at-handover charge for an order whose goods are ready to hand
// over. The single charge is split to the seller and rider subaccounts; the
// backend refuses (400) until a rider is at the door with the goods, and 409s
// if the order is already paid.
export async function initializeHandoverPayment(
  orderId: string,
  cookie: string | undefined,
): Promise<PaymentInitializeResponse> {
  return apiFetch<PaymentInitializeResponse>(
    `/payments/handover/${encodeURIComponent(orderId)}/initialize`,
    { method: 'POST', cookie, body: {} },
  );
}
