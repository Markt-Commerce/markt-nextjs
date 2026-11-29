import 'server-only';
import { apiFetch } from './client';
import type { FeedPage, MainFeedTab, Niche, NichePage, TrendingShop } from '@/lib/types/feed';
import { MAIN_FEED_TABS } from '@/lib/types/feed';

export const FEED_PER_PAGE = 10;

// All four are live in markt_python (FeedService._generate_fresh_feed).
const MAIN_TAB_PATHS: Record<MainFeedTab, string> = {
  for_you: '/socials/feed',
  following: '/socials/feed/following',
  discover: '/socials/feed/discover',
  trending: '/socials/feed/trending',
};

export function isMainTab(tab: string): tab is MainFeedTab {
  return (MAIN_FEED_TABS as readonly string[]).includes(tab);
}

/**
 * One page of a home timeline: a built-in tab, or a niche id for that
 * community's feed. Same endpoints and paging as the mobile home screen.
 */
export async function getFeedPage(tab: string, page: number, cookie: string | undefined, forceRefresh = false): Promise<FeedPage> {
  const q = new URLSearchParams({ page: String(page), per_page: String(FEED_PER_PAGE) });
  if (forceRefresh && tab === 'for_you') q.set('force_refresh', 'true');
  const path = isMainTab(tab) ? MAIN_TAB_PATHS[tab] : `/socials/feed/niche/${encodeURIComponent(tab)}`;
  return apiFetch<FeedPage>(`${path}?${q}`, { cookie, cache: 'no-store' });
}

/** Communities the user has joined — these become the home tabs. */
export async function getMyNiches(cookie: string | undefined, perPage = 20): Promise<Niche[]> {
  const res = await apiFetch<{ items: { niche: Niche }[] }>(`/socials/my-niches?page=1&per_page=${perPage}`, {
    cookie,
    cache: 'no-store',
  });
  return (res.items ?? []).map((m) => ({ ...m.niche, is_member: true }));
}

export async function discoverNiches(
  cookie: string | undefined,
  opts: { search?: string; page?: number; perPage?: number; sort?: 'trending' | 'newest' | 'members' | 'name'; membership?: 'joined' | 'not_joined' } = {}
): Promise<NichePage> {
  const q = new URLSearchParams({ page: String(opts.page ?? 1), per_page: String(opts.perPage ?? 20) });
  if (opts.search?.trim()) q.set('search', opts.search.trim());
  if (opts.sort) q.set('sort', opts.sort);
  if (opts.membership) q.set('membership', opts.membership);
  return apiFetch<NichePage>(`/socials/niches?${q}`, { cookie, cache: 'no-store' });
}

/** Posts in one community (the niche feed endpoint, posts only). */
export async function getNicheFeed(id: string, page: number, cookie: string | undefined): Promise<FeedPage> {
  return getFeedPage(id, page, cookie);
}

export async function getNiche(id: string, cookie: string | undefined): Promise<Niche> {
  return apiFetch<Niche>(`/socials/niches/${encodeURIComponent(id)}`, { cookie, cache: 'no-store' });
}

export async function joinNiche(id: string, cookie: string | undefined): Promise<void> {
  await apiFetch(`/socials/niches/${encodeURIComponent(id)}/join`, { method: 'POST', cookie });
}

export async function leaveNiche(id: string, cookie: string | undefined): Promise<void> {
  await apiFetch(`/socials/niches/${encodeURIComponent(id)}/leave`, { method: 'POST', cookie });
}

export async function getTrendingShops(cookie: string | undefined): Promise<TrendingShop[]> {
  const res = await apiFetch<{ shops?: TrendingShop[] } | TrendingShop[]>('/users/shops/trending', { cookie, cache: 'no-store' });
  return Array.isArray(res) ? res : (res.shops ?? []);
}

/** Saving something already saved is a no-op server-side, not an error. */
export async function saveContent(type: 'post' | 'product', id: string, cookie: string | undefined): Promise<void> {
  await apiFetch('/socials/saved', { method: 'POST', cookie, body: { content_type: type, content_id: id } });
}

export async function unsaveContent(type: 'post' | 'product', id: string, cookie: string | undefined): Promise<void> {
  await apiFetch(`/socials/saved/${type}/${encodeURIComponent(id)}`, { method: 'DELETE', cookie });
}
