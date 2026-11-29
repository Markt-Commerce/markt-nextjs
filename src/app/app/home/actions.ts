'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { ApiError } from '@/lib/api/client';
import { addCartItem } from '@/lib/api/cart';
import { getOrCreateRoom } from '@/lib/api/chat';
import { getFeedPage, joinNiche, leaveNiche, saveContent, unsaveContent } from '@/lib/api/feed';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { createPost, togglePostLike } from '@/lib/api/social';
import { uploadMedia } from '@/lib/api/media';
import { apiFetch } from '@/lib/api/client';
import type { FeedPage } from '@/lib/types/feed';
import { blockUser, reportContent, unblockUser } from '@/lib/api/people';
import type { ReportableType, ReportReason } from '@/lib/types/people';

const MAX_IMAGES = 4;

/**
 * The home composer. Posts to the main feed, or — when `niche_id` is set —
 * into that community, the same way the mobile app's niche composer does.
 */
export async function createHomePostAction(formData: FormData): Promise<{ error?: string }> {
  const caption = String(formData.get('caption') ?? '').trim();
  const images = formData.getAll('images').filter((f): f is File => f instanceof File && f.size > 0).slice(0, MAX_IMAGES);
  const productId = String(formData.get('product_id') ?? '').trim();
  const nicheId = String(formData.get('niche_id') ?? '').trim();
  const status = formData.get('status') === 'draft' ? 'draft' : 'active';

  if (!caption && images.length === 0 && !productId) return { error: 'Add some text, a photo, or tag a product first.' };

  const cookie = await getForwardedCookie();
  const mediaIds: number[] = [];
  for (const image of images) {
    try {
      const fd = new FormData();
      fd.append('file', image);
      mediaIds.push((await uploadMedia(fd, cookie)).id);
    } catch {
      return { error: `Could not upload ${image.name}. Try a different photo.` };
    }
  }

  try {
    if (nicheId) {
      await apiFetch(`/socials/niches/${encodeURIComponent(nicheId)}/posts`, {
        method: 'POST',
        cookie,
        body: {
          caption,
          status,
          ...(mediaIds.length ? { media_ids: mediaIds } : {}),
          ...(productId ? { products: [{ product_id: productId }] } : {}),
        },
      });
    } else {
      await createPost(caption, mediaIds, productId ? [productId] : [], cookie, status);
    }
  } catch (err) {
    if (err instanceof ApiError && err.status === 403) return { error: 'You can’t post in this community.' };
    return { error: 'Could not post. Try again.' };
  }
  return {};
}

/** Infinite scroll: the client asks for the next page of the tab it shows. */
export async function loadFeedPageAction(tab: string, page: number): Promise<FeedPage | { error: string }> {
  try {
    return await getFeedPage(tab, page, await getForwardedCookie());
  } catch {
    return { error: 'Could not load more. Try again.' };
  }
}

export async function likePostAction(postId: string): Promise<{ ok: boolean }> {
  try {
    await togglePostLike(postId, await getForwardedCookie());
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function setSavedAction(type: 'post' | 'product', id: string, saved: boolean): Promise<{ ok: boolean }> {
  try {
    const cookie = await getForwardedCookie();
    if (saved) await saveContent(type, id, cookie);
    else await unsaveContent(type, id, cookie);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function quickAddToCartAction(productId: string): Promise<{ ok: boolean; error?: string }> {
  try {
    await addCartItem(productId, 1, await getForwardedCookie());
  } catch (err) {
    return { ok: false, error: err instanceof ApiError && err.status === 403 ? 'Switch to a buyer account to shop.' : 'Could not add to cart.' };
  }
  // The rail's cart badge is rendered by the /app layout.
  revalidatePath('/app', 'layout');
  return { ok: true };
}

/** Opens (or reuses) the buyer↔seller room about this product. */
export async function chatAboutProductAction(sellerUserId: string, productId: string): Promise<{ error: string }> {
  const user = await requireSession();
  let roomId: number;
  try {
    roomId = (await getOrCreateRoom({ buyerId: user.id, sellerId: sellerUserId, productId }, await getForwardedCookie())).id;
  } catch {
    return { error: 'Could not start a chat. Try again.' };
  }
  redirect(`/app/chat/${roomId}`);
}

export async function setNicheMembershipAction(nicheId: string, join: boolean): Promise<{ ok: boolean }> {
  try {
    const cookie = await getForwardedCookie();
    if (join) await joinNiche(nicheId, cookie);
    else await leaveNiche(nicheId, cookie);
  } catch {
    return { ok: false };
  }
  // Joined communities are the home tabs and the rail's list.
  revalidatePath('/app/home');
  revalidatePath('/app/communities');
  return { ok: true };
}

// --- Moderation (mobile ContentActionsSheet parity) ---------------------------

export async function reportAction(
  type: ReportableType,
  id: string,
  reason: ReportReason,
  details?: string
): Promise<{ ok: boolean; already?: boolean }> {
  try {
    const res = await reportContent(type, id, reason, details?.trim() || undefined, await getForwardedCookie());
    return { ok: true, already: !!res?.already_reported };
  } catch {
    return { ok: false };
  }
}

export async function setBlockedAction(userId: string, blocked: boolean): Promise<{ ok: boolean }> {
  try {
    const cookie = await getForwardedCookie();
    if (blocked) await blockUser(userId, cookie);
    else await unblockUser(userId, cookie);
  } catch {
    return { ok: false };
  }
  // The server drops blocked authors from every later feed response.
  revalidatePath('/app', 'layout');
  return { ok: true };
}

/** Message a seller from their shop page (no product attached). */
export async function chatWithSellerAction(sellerUserId: string): Promise<{ error: string }> {
  const user = await requireSession();
  let roomId: number;
  try {
    roomId = (await getOrCreateRoom({ buyerId: user.id, sellerId: sellerUserId }, await getForwardedCookie())).id;
  } catch {
    return { error: 'Could not start a chat. Try again.' };
  }
  redirect(`/app/chat/${roomId}`);
}

/** Seller messages the buyer about their request (mobile requests tab). */
export async function chatAboutRequestAction(buyerUserId: string, requestId: string): Promise<{ error: string }> {
  const user = await requireSession();
  let roomId: number;
  try {
    roomId = (await getOrCreateRoom({ buyerId: buyerUserId, sellerId: user.id, requestId }, await getForwardedCookie())).id;
  } catch {
    return { error: 'Could not start a chat. Try again.' };
  }
  redirect(`/app/chat/${roomId}`);
}
