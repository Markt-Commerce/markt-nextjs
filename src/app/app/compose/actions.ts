'use server';

import { revalidatePath } from 'next/cache';
import { ApiError, apiFetch } from '@/lib/api/client';
import { getMyNiches } from '@/lib/api/feed';
import { uploadMedia } from '@/lib/api/media';
import { listMyProducts } from '@/lib/api/products';
import { createRequest } from '@/lib/api/requests';
import { safeFetch } from '@/lib/api/safe';
import { getForwardedCookie, getSession } from '@/lib/api/session';
import { primaryImageUrl } from '@/lib/types/product';

export interface ComposeContext {
  niches: { id: string; name: string }[];
  products: { id: string; name: string; price: number; image?: string }[];
}

/** Loaded when the modal opens, not on every page render. */
export async function getComposeContextAction(): Promise<ComposeContext> {
  const cookie = await getForwardedCookie();
  const user = await getSession();
  const [niches, products] = await Promise.all([
    safeFetch(() => getMyNiches(cookie, 50), []),
    user?.current_role === 'seller' ? safeFetch(() => listMyProducts(cookie), []) : Promise.resolve([]),
  ]);
  return {
    niches: niches.map((n) => ({ id: n.id, name: n.name })),
    products: products.map((p) => ({ id: p.id, name: p.name, price: p.price, image: primaryImageUrl(p) })),
  };
}

type Result = { ok: true; href: string } | { ok: false; error: string };

async function uploadAll(files: File[], cookie: string | undefined): Promise<number[] | string> {
  const ids: number[] = [];
  for (const f of files) {
    try {
      const fd = new FormData();
      fd.append('file', f);
      ids.push((await uploadMedia(fd, cookie)).id);
    } catch {
      return `Could not upload ${f.name}. Try a different photo.`;
    }
  }
  return ids;
}

function files(formData: FormData, max: number): File[] {
  return formData.getAll('images').filter((f): f is File => f instanceof File && f.size > 0).slice(0, max);
}

function apiMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    const body = err.body as { errors?: { json?: Record<string, string[]> } } | undefined;
    const field = body?.errors?.json && Object.entries(body.errors.json)[0];
    if (field) return `${field[0].replace(/_/g, ' ')}: ${field[1][0]}`;
    if (err.status === 403) return 'Your account can’t do this in its current mode.';
  }
  return fallback;
}

/** Buyer request — mobile's "Create Buyer Request" sheet. */
export async function createRequestAction(formData: FormData): Promise<Result> {
  const title = String(formData.get('title') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const budget = Number(String(formData.get('budget') ?? '').replace(/[^\d.]/g, ''));
  if (title.length < 3) return { ok: false, error: 'Give your request a short title.' };
  if (!description) return { ok: false, error: 'Describe what you’re looking for.' };

  const cookie = await getForwardedCookie();
  const media = await uploadAll(files(formData, 4), cookie);
  if (typeof media === 'string') return { ok: false, error: media };
  try {
    const created = await createRequest(
      { title, description, ...(budget > 0 ? { budget } : {}), ...(media.length ? { media_ids: media } : {}) },
      cookie
    );
    revalidatePath('/app/requests');
    return { ok: true, href: `/app/requests/${created.id}` };
  } catch (err) {
    return { ok: false, error: apiMessage(err, 'Could not post your request. Try again.') };
  }
}

/** Seller product — mobile's "Create Product" sheet (core fields). */
export async function createProductAction(formData: FormData): Promise<Result> {
  const name = String(formData.get('name') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const price = Number(formData.get('price'));
  const compareAt = Number(formData.get('compare_at_price'));
  const stock = Number(formData.get('stock') ?? 1);
  if (name.length < 2) return { ok: false, error: 'Product name needs at least 2 characters.' };
  if (!(price >= 0.01)) return { ok: false, error: 'Enter a price.' };
  if (compareAt && compareAt <= price) return { ok: false, error: 'The “was” price must be higher than the price.' };
  if (!Number.isInteger(stock) || stock < 0) return { ok: false, error: 'Stock must be a whole number.' };

  const cookie = await getForwardedCookie();
  const media = await uploadAll(files(formData, 8), cookie);
  if (typeof media === 'string') return { ok: false, error: media };
  try {
    const created = await apiFetch<{ id: string }>('/products/', {
      method: 'POST',
      cookie,
      body: {
        name,
        price,
        stock,
        status: 'active',
        ...(description ? { description } : {}),
        ...(compareAt ? { compare_at_price: compareAt } : {}),
        ...(media.length ? { media_ids: media } : {}),
      },
    });
    revalidatePath('/app/home');
    return { ok: true, href: `/app/marketplace/product/${created.id}` };
  } catch (err) {
    return { ok: false, error: apiMessage(err, 'Could not create the product. Try again.') };
  }
}

/** Seller community — mobile's "Create community" sheet. */
export async function createCommunityAction(formData: FormData): Promise<Result> {
  const name = String(formData.get('name') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const visibility = formData.get('visibility') === 'private' ? 'private' : 'public';
  const allowBuyers = formData.get('allow_buyer_posts') === 'on';
  if (name.length < 3) return { ok: false, error: 'Name your community (3+ characters).' };
  if (!description) return { ok: false, error: 'Say what the community is about.' };

  const cookie = await getForwardedCookie();
  try {
    const created = await apiFetch<{ id?: string } | undefined>('/socials/niches', {
      method: 'POST',
      cookie,
      body: { name, description, visibility, allow_buyer_posts: allowBuyers, allow_seller_posts: true },
    });
    revalidatePath('/app/home');
    revalidatePath('/app/communities');
    return { ok: true, href: created?.id ? `/app/communities/${encodeURIComponent(created.id)}` : '/app/communities' };
  } catch (err) {
    return { ok: false, error: apiMessage(err, 'Could not create the community. Try again.') };
  }
}
