'use server';

import { revalidatePath } from 'next/cache';
import { ApiError } from '@/lib/api/client';
import {
  addReaction,
  createRoomDiscount,
  listRoomDiscounts,
  markMessagesRead,
  removeReaction,
  respondToDiscount,
  respondToOffer,
  sendChatMessage,
  sendMessage,
} from '@/lib/api/chat';
import { uploadMedia } from '@/lib/api/media';
import { listMyProducts } from '@/lib/api/products';
import { listMyRequests } from '@/lib/api/requests';
import { safeFetch } from '@/lib/api/safe';
import { getForwardedCookie, getSession } from '@/lib/api/session';
import { primaryImageUrl } from '@/lib/types/product';
import type { RoomDiscount } from '@/lib/types/chat';

function fail(err: unknown, fallback: string) {
  if (err instanceof ApiError && err.status === 403) return { error: 'You can’t do that in this conversation.' };
  return { error: fallback };
}

export async function sendMessageAction(roomId: number, content: string): Promise<{ error?: string }> {
  const trimmed = content.trim();
  if (!trimmed) return { error: 'Message is empty.' };
  try {
    await sendMessage(roomId, trimmed, await getForwardedCookie());
  } catch (err) {
    return fail(err, 'Could not send. Try again.');
  }
  revalidatePath('/app/chat');
  return {};
}

const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

/** Upload a photo or video, then send it as an image/video message (mobile: Photos in the attach sheet). */
export async function sendImageAction(roomId: number, formData: FormData): Promise<{ error?: string }> {
  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) return { error: 'Choose a photo or video.' };
  const isVideo = file.type.startsWith('video/');
  if (!isVideo && !file.type.startsWith('image/')) return { error: 'Only photos and videos can be sent here.' };
  if (isVideo && file.size > MAX_VIDEO_BYTES) return { error: 'Videos can be up to 50 MB.' };
  const cookie = await getForwardedCookie();
  let url: string | undefined;
  try {
    const fd = new FormData();
    fd.append('file', file);
    const media = await uploadMedia(fd, cookie);
    url = media.original_url;
  } catch {
    return { error: `Could not upload that ${isVideo ? 'video' : 'photo'}.` };
  }
  if (!url) return { error: `Could not upload that ${isVideo ? 'video' : 'photo'}.` };
  try {
    await sendChatMessage(roomId, { content: url, message_type: isVideo ? 'video' : 'image', message_data: { url } }, cookie);
  } catch (err) {
    return fail(err, `Could not send the ${isVideo ? 'video' : 'photo'}.`);
  }
  revalidatePath('/app/chat');
  return {};
}

/** Share one of your products as a product card (mobile: Product in the attach sheet). */
export async function shareProductAction(roomId: number, productId: string): Promise<{ error?: string }> {
  try {
    await sendChatMessage(roomId, { content: 'Sharing product', message_type: 'product', message_data: { product_id: productId } }, await getForwardedCookie());
  } catch (err) {
    return fail(err, 'Could not share that product.');
  }
  return {};
}

/** Share one of your requests (mobile sends it as text with request data). */
export async function shareRequestAction(roomId: number, req: { id: string; title: string; description?: string; budget?: number }): Promise<{ error?: string }> {
  try {
    await sendChatMessage(
      roomId,
      {
        content: `Sharing request: ${req.title}`,
        message_type: 'text',
        message_data: { request_id: req.id, request: { title: req.title, description: req.description, budget: req.budget } },
      },
      await getForwardedCookie()
    );
  } catch (err) {
    return fail(err, 'Could not share that request.');
  }
  return {};
}

export async function reactAction(messageId: number, type: string, add: boolean): Promise<{ ok: boolean }> {
  try {
    const cookie = await getForwardedCookie();
    if (add) await addReaction(messageId, type, cookie);
    else await removeReaction(messageId, type, cookie);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function respondOfferAction(offerId: number, response: 'accept' | 'reject'): Promise<{ error?: string }> {
  try {
    await respondToOffer(offerId, response, await getForwardedCookie());
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) return { error: 'That offer was already answered.' };
    if (err instanceof ApiError && err.status === 404) return { error: 'Answering offers needs the latest server update.' };
    return fail(err, 'Could not respond to the offer.');
  }
  return {};
}

export async function respondDiscountAction(discountId: number, response: 'accepted' | 'rejected'): Promise<{ error?: string }> {
  try {
    await respondToDiscount(discountId, response, await getForwardedCookie());
  } catch (err) {
    return fail(err, 'Could not respond to the offer.');
  }
  return {};
}

export async function createDiscountAction(
  roomId: number,
  input: { type: 'percentage' | 'fixed_amount'; value: number; days: number; minimum?: number; productId?: string; note?: string }
): Promise<{ error?: string }> {
  if (!(input.value > 0)) return { error: 'Enter how much off.' };
  if (input.type === 'percentage' && input.value > 90) return { error: 'Keep percentage discounts at 90% or less.' };
  const expires = new Date(Date.now() + Math.max(1, Math.min(30, input.days)) * 86_400_000).toISOString();
  try {
    await createRoomDiscount(
      roomId,
      {
        discount_type: input.type,
        discount_value: input.value,
        expires_at: expires,
        ...(input.minimum ? { minimum_order_amount: input.minimum } : {}),
        ...(input.productId ? { product_id: input.productId } : {}),
        ...(input.note?.trim() ? { discount_message: input.note.trim() } : {}),
      },
      await getForwardedCookie()
    );
  } catch (err) {
    return fail(err, 'Could not send the discount.');
  }
  return {};
}

export async function roomDiscountsAction(roomId: number): Promise<RoomDiscount[]> {
  return safeFetch(async () => listRoomDiscounts(roomId, await getForwardedCookie()), []);
}

/** What the attach menu offers: your products (sellers) or requests (buyers). */
export async function attachContextAction(): Promise<{
  products: { id: string; name: string; price: number; image?: string }[];
  requests: { id: string; title: string; description?: string; budget?: number }[];
}> {
  const cookie = await getForwardedCookie();
  const user = await getSession();
  if (user?.current_role === 'seller') {
    const products = await safeFetch(() => listMyProducts(cookie), []);
    return { products: products.map((p) => ({ id: p.id, name: p.name, price: p.price, image: primaryImageUrl(p) })), requests: [] };
  }
  const reqs = await safeFetch(() => listMyRequests(cookie), { items: [], pagination: { page: 1, per_page: 20, total_items: 0, total_pages: 0 } });
  return {
    products: [],
    requests: reqs.items.filter((r) => r.status === 'OPEN').map((r) => ({ id: r.id, title: r.title, description: r.description, budget: r.budget })),
  };
}

export async function markReadAction(roomId: number): Promise<void> {
  try {
    await markMessagesRead(roomId, await getForwardedCookie());
  } catch {
    // Best-effort.
  }
  revalidatePath('/app/chat');
  revalidatePath('/app', 'layout');
}
