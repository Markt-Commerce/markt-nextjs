/**
 * Hybrid feed types — the same `/socials/feed*` contract the mobile app's home
 * screen renders (markt_mobile/types/feed.ts). One list carries both posts and
 * products; `item.type` decides which card draws it.
 */

export interface FeedPagination {
  page: number;
  per_page: number;
  total: number;
  pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface FeedUser {
  id: string;
  username: string;
  profile_picture: string | null;
}

export interface FeedPostMedia {
  url: string;
  type: string;
  aspect_ratio?: string;
}

export interface FeedPostNiche {
  id: string;
  name: string;
  slug: string;
}

export interface TaggedProduct {
  id: string;
  name: string;
  price: number;
  image_url?: string | null;
  shop_name?: string | null;
  /** False when it is sold out or no longer active. */
  is_available?: boolean;
}

export interface FeedPost {
  id: string;
  type: 'post';
  caption: string | null;
  user: FeedUser;
  media: FeedPostMedia[];
  likes_count: number;
  comments_count: number;
  liked_by_me?: boolean;
  is_saved?: boolean;
  views_count?: number;
  created_at: string;
  niche: FeedPostNiche | null;
  products?: { product_id: string; product?: TaggedProduct | null }[];
}

export interface FeedProductImage {
  url: string;
  type: string;
  sort_order: number;
  is_featured: boolean;
  alt_text: string | null;
}

export interface FeedProduct {
  id: string;
  type: 'product';
  name: string;
  description: string | null;
  price: number;
  compare_at_price?: number | null;
  seller: {
    id: number;
    shop_name: string;
    follower_count?: number;
    is_followed?: boolean;
    user: FeedUser;
  };
  images: FeedProductImage[];
  rating: number;
  reviews_count: number;
  created_at: string;
}

export type FeedItem = FeedPost | FeedProduct;

export interface FeedPage {
  items: FeedItem[];
  pagination: FeedPagination;
}

/** Built-in timelines. Anything else in `?tab=` is a niche id. */
export const MAIN_FEED_TABS = ['for_you', 'following', 'discover', 'trending'] as const;
export type MainFeedTab = (typeof MAIN_FEED_TABS)[number];

export const MAIN_TAB_LABELS: Record<MainFeedTab, string> = {
  for_you: 'For you',
  following: 'Following',
  discover: 'Discover',
  trending: 'Trending',
};

export interface Niche {
  id: string;
  name: string;
  slug: string;
  description?: string;
  member_count?: number;
  post_count?: number;
  image_url?: string | null;
  banner_url?: string | null;
  is_member?: boolean;
  visibility?: string;
  allow_buyer_posts?: boolean;
  allow_seller_posts?: boolean;
}

export interface NichePage {
  items: Niche[];
  pagination: { page: number; per_page: number; total?: number; total_items?: number; pages?: number; has_next?: boolean };
}

export interface TrendingShop {
  id: number;
  shop_name: string;
  shop_slug?: string;
  description?: string | null;
  verification_status?: string;
  average_rating?: number;
  user?: FeedUser;
  stats?: { product_count: number; post_count: number; follower_count: number };
}

/** "now", "5m", "3h", "2d", "4w" — the timeline's compact age. */
export function compactAge(value: string, now = Date.now()): string {
  // The API sends naive UTC timestamps ("2026-11-27T10:00:00"); without a zone
  // the browser would read them as local time and skew every age by the offset.
  const iso = /[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}Z`;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const s = Math.max(0, Math.floor((now - t) / 1000));
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 604800) return `${Math.floor(s / 86400)}d`;
  return `${Math.floor(s / 604800)}w`;
}

/**
 * Dates are shown in West Africa Time with a fixed locale — the app does the
 * same (watTime/watDate). Formatting in "the user's locale" rendered one
 * string on the server and another in the browser (en-US vs en-GB), which
 * broke hydration.
 */
const WAT = 'Africa/Lagos';
function parseApiDate(value: string): Date {
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}Z`);
}
export function watDateTime(value: string): string {
  return parseApiDate(value).toLocaleString('en-NG', { timeZone: WAT, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}
export function watTime(value: string): string {
  return parseApiDate(value).toLocaleTimeString('en-NG', { timeZone: WAT, hour: 'numeric', minute: '2-digit' });
}
export function watDate(value: string): string {
  return parseApiDate(value).toLocaleDateString('en-NG', { timeZone: WAT, day: 'numeric', month: 'short' });
}
export function isSameWatDay(value: string, other: Date = new Date()): boolean {
  const day = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: WAT });
  return day(parseApiDate(value)) === day(other);
}

/** 1234 → "1.2K", like the X action bar. */
export function compactCount(n: number | undefined | null): string {
  if (!n) return '';
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, '')}K`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
}

export function discountPercent(price: number, compareAt?: number | null): number | null {
  if (!compareAt || compareAt <= price) return null;
  const pct = Math.round(((compareAt - price) / compareAt) * 100);
  return pct > 0 ? pct : null;
}

/**
 * `/socials/user/<id>/posts` and the post detail endpoint use the older post
 * shape (social_media[].media, like_count). This maps one onto the feed shape
 * so profile and shop pages render with the same PostCard as Home.
 */
export function feedPostFromListPost(p: {
  id: string;
  user_id: string;
  user?: { id?: string; username: string; profile_picture_url?: string };
  caption?: string | null;
  like_count?: number;
  likes_count?: number;
  comment_count?: number;
  comments_count?: number;
  liked_by_me?: boolean;
  is_saved?: boolean;
  created_at: string;
  social_media?: { media?: { original_url?: string; thumbnail_url?: string; media_type?: string } }[];
  niche_context?: { niche_id: string; niche_name: string; niche_slug?: string } | null;
  products?: { product_id: string; product?: TaggedProduct | null }[];
}): FeedPost {
  return {
    id: p.id,
    type: 'post',
    caption: p.caption ?? null,
    user: { id: p.user?.id ?? p.user_id, username: p.user?.username ?? 'User', profile_picture: p.user?.profile_picture_url ?? null },
    media: (p.social_media ?? [])
      .map((m) => ({ url: m.media?.original_url ?? m.media?.thumbnail_url ?? '', type: m.media?.media_type ?? 'image' }))
      .filter((m) => m.url),
    likes_count: p.likes_count ?? p.like_count ?? 0,
    comments_count: p.comments_count ?? p.comment_count ?? 0,
    liked_by_me: p.liked_by_me,
    is_saved: p.is_saved,
    created_at: p.created_at,
    niche: p.niche_context ? { id: p.niche_context.niche_id, name: p.niche_context.niche_name, slug: p.niche_context.niche_slug ?? '' } : null,
    products: p.products,
  };
}
