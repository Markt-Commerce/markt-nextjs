'use server';

import { ApiError } from '@/lib/api/client';
import { initializePayment, initializeHandoverPayment } from '@/lib/api/payments';
import { getForwardedCookie } from '@/lib/api/session';

export async function initiatePaymentAction(orderId: string): Promise<{ url?: string; error?: string }> {
  try {
    const res = await initializePayment(orderId, await getForwardedCookie());
    if (!res.authorization_url) return { error: 'Payment could not be started (no redirect URL returned).' };
    return { url: res.authorization_url };
  } catch (err) {
    return { error: err instanceof ApiError ? `${err.message} (${err.status})` : 'Could not start payment.' };
  }
}

// Payment-at-handover: pay the order whose goods are at the door. The backend
// gates readiness (400 if the rider isn't there yet) and 409s if already paid,
// so those messages are surfaced as-is.
export async function initiateHandoverPaymentAction(orderId: string): Promise<{ url?: string; error?: string }> {
  try {
    const res = await initializeHandoverPayment(orderId, await getForwardedCookie());
    if (!res.authorization_url) return { error: 'Payment could not be started (no redirect URL returned).' };
    return { url: res.authorization_url };
  } catch (err) {
    return { error: err instanceof ApiError ? `${err.message} (${err.status})` : 'Could not start payment.' };
  }
}
