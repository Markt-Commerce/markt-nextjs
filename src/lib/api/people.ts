import 'server-only';
import { apiFetch } from './client';
import type {
  GamificationMe,
  GamificationProfile,
  Leaderboard,
  PointsHistory,
  PublicProfile,
  ShopDetail,
  ShopList,
  ShopProduct,
  BlockedUser,
  BadgeProgress,
  TierDef,
  ReportReason,
  ReportableType,
} from '@/lib/types/people';

// --- Profiles ----------------------------------------------------------------

export async function getPublicProfile(userId: string, cookie: string | undefined): Promise<PublicProfile> {
  return apiFetch<PublicProfile>(`/users/${encodeURIComponent(userId)}/public`, { cookie, cache: 'no-store' });
}

// --- Shops -------------------------------------------------------------------

export async function listShops(
  cookie: string | undefined,
  opts: { page?: number; perPage?: number; search?: string; category?: string; sortBy?: 'rating' | 'followers' | 'recent' | 'name' } = {}
): Promise<ShopList> {
  const q = new URLSearchParams({ page: String(opts.page ?? 1), per_page: String(opts.perPage ?? 20) });
  if (opts.search?.trim()) q.set('search', opts.search.trim());
  if (opts.category) q.set('category', opts.category);
  if (opts.sortBy) q.set('sort_by', opts.sortBy);
  return apiFetch<ShopList>(`/users/shops?${q}`, { cookie, cache: 'no-store' });
}

export async function listShopCategories(cookie: string | undefined): Promise<{ id: number; name: string; slug: string }[]> {
  return (await apiFetch<{ categories: { id: number; name: string; slug: string }[] }>('/users/shops/categories', { cookie, cache: 'no-store' })).categories ?? [];
}

export async function getShop(shopId: number | string, cookie: string | undefined): Promise<ShopDetail> {
  return apiFetch<ShopDetail>(`/users/shops/${encodeURIComponent(String(shopId))}`, { cookie, cache: 'no-store' });
}

/**
 * A shop's products. `GET /products/?seller_id=` currently ignores the filter
 * and returns every product, so the list is filtered here by `seller_id`
 * (bounded to the first 100 products) until the backend honours it.
 */
export async function listShopProducts(shopId: number, cookie: string | undefined): Promise<ShopProduct[]> {
  const res = await apiFetch<{ items: ShopProduct[] }>(`/products/?seller_id=${shopId}&per_page=100`, { cookie, cache: 'no-store' });
  return (res.items ?? []).filter((p) => p.seller_id === shopId && p.status !== 'inactive');
}

// --- Gamification ------------------------------------------------------------

export async function getMyRewards(cookie: string | undefined): Promise<GamificationMe> {
  return apiFetch<GamificationMe>('/gamification/me', { cookie, cache: 'no-store' });
}

export async function getUserRewards(userId: string, cookie: string | undefined): Promise<GamificationProfile> {
  return apiFetch<GamificationProfile>(`/gamification/users/${encodeURIComponent(userId)}/profile`, { cookie, cache: 'no-store' });
}

export async function getUserBadges(userId: string, cookie: string | undefined): Promise<BadgeProgress[]> {
  return (await apiFetch<{ items: BadgeProgress[] }>(`/gamification/users/${encodeURIComponent(userId)}/badges`, { cookie, cache: 'no-store' })).items ?? [];
}

export async function getTiers(cookie: string | undefined): Promise<TierDef[]> {
  return apiFetch<TierDef[]>('/gamification/tiers', { cookie, cache: 'no-store' });
}

export async function getLeaderboard(cookie: string | undefined, period: 'weekly' | 'alltime' = 'weekly', perPage = 25): Promise<Leaderboard> {
  return apiFetch<Leaderboard>(`/gamification/leaderboard?period=${period}&per_page=${perPage}`, { cookie, cache: 'no-store' });
}

export async function getPointsHistory(cookie: string | undefined, perPage = 30): Promise<PointsHistory> {
  return apiFetch<PointsHistory>(`/gamification/points/history?per_page=${perPage}`, { cookie, cache: 'no-store' });
}

// --- Moderation --------------------------------------------------------------

export async function reportContent(
  type: ReportableType,
  id: string,
  reason: ReportReason,
  details: string | undefined,
  cookie: string | undefined
): Promise<{ already_reported?: boolean }> {
  return apiFetch('/moderation/reports', {
    method: 'POST',
    cookie,
    body: { content_type: type, content_id: id, reason, ...(details ? { details } : {}) },
  });
}

export async function blockUser(userId: string, cookie: string | undefined): Promise<void> {
  await apiFetch(`/moderation/blocks/${encodeURIComponent(userId)}`, { method: 'POST', cookie });
}

export async function unblockUser(userId: string, cookie: string | undefined): Promise<void> {
  await apiFetch(`/moderation/blocks/${encodeURIComponent(userId)}`, { method: 'DELETE', cookie });
}

export async function listBlocked(cookie: string | undefined): Promise<BlockedUser[]> {
  return (await apiFetch<{ blocked: BlockedUser[] }>('/moderation/blocks', { cookie, cache: 'no-store' })).blocked ?? [];
}

export async function setLeaderboardOptOut(optOut: boolean, cookie: string | undefined): Promise<void> {
  await apiFetch('/gamification/me/preferences', { method: 'PATCH', cookie, body: { opt_out_leaderboard: optOut } });
}
