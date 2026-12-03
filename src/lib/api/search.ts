import 'server-only';
import { apiFetch } from './client';
import type { PostDetail } from '@/lib/types/post';
import type { Product } from '@/lib/types/product';

export interface SearchSeller {
  id: number;
  shop_name: string;
  shop_slug: string;
  profile_picture_url?: string | null;
  total_products?: number;
  average_rating?: number;
  verification_status?: string;
}

export interface GlobalSearch {
  page: number;
  per_page: number;
  sellers: SearchSeller[];
  products: Product[];
  posts: PostDetail[];
}

/** GET /search/ — sellers, products and posts in one call (mobile's Search tab). */
export async function globalSearch(term: string, cookie: string | undefined, page = 1, perPage = 20): Promise<GlobalSearch> {
  const q = new URLSearchParams({ search: term, page: String(page), per_page: String(perPage) });
  return apiFetch<GlobalSearch>(`/search/?${q}`, { cookie, cache: 'no-store' });
}
