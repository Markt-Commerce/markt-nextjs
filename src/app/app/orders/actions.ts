'use server';

import { revalidatePath } from 'next/cache';
import { ApiError } from '@/lib/api/client';
import { cancelOrder } from '@/lib/api/orders';
import { initializeHandoverPayment } from '@/lib/api/payments';
import { getForwardedCookie } from '@/lib/api/session';

export async function cancelOrderAction(orderId: string): Promise<{ error?: string }> {
  try {
    await cancelOrder(orderId, undefined, await getForwardedCookie());
  } catch (err) {
    return { error: err instanceof ApiError ? `${err.message} (${err.status})` : 'Could not cancel order.' };
  }

  revalidatePath(`/app/orders/${orderId}`);
  revalidatePath('/app/orders');
  return {};
}

// Payment-at-handover: pay the order whose goods are at the door. Returns the
// Paystack redirect URL. The backend gates readiness (400 before the rider is
// there) and 409s if already paid; those messages surface as-is.
export async function payAtHandoverAction(orderId: string): Promise<{ url?: string; error?: string }> {
  try {
    const res = await initializeHandoverPayment(orderId, await getForwardedCookie());
    if (!res.authorization_url) return { error: 'Payment could not be started (no redirect URL returned).' };
    return { url: res.authorization_url };
  } catch (err) {
    return { error: err instanceof ApiError ? `${err.message} (${err.status})` : 'Could not start payment.' };
  }
}
