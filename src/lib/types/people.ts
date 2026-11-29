/** Profiles, shops, gamification and moderation — shapes from the live API. */

export interface PublicProfile {
  id: string;
  username: string;
  profile_picture: string | null;
  joined_at: string;
  is_seller: boolean;
  is_self: boolean;
  is_followed: boolean;
  followers_count: number;
  following_count: number;
  posts_count: number;
  shop?: {
    id: number;
    shop_name: string;
    shop_slug: string;
    description?: string | null;
    average_rating?: number;
    total_raters?: number;
    products_count?: number;
    verification_status?: string;
  } | null;
}

export interface ShopUser {
  id: string;
  username: string;
  profile_picture: string | null;
}

export interface ShopSummary {
  id: number;
  shop_name: string;
  shop_slug: string;
  description: string | null;
  banner_url?: string | null;
  average_rating: number;
  total_raters: number;
  is_followed?: boolean;
  verification_status?: string;
  categories: { id: number; name: string; slug: string }[];
  user: ShopUser;
  stats?: { follower_count: number; post_count: number; product_count: number };
}

export interface ShopList {
  shops: ShopSummary[];
  pagination: { page: number; per_page: number; total: number; pages: number; has_next: boolean; has_prev: boolean };
}

export interface ShopDetail extends ShopSummary {
  can_follow?: boolean;
  policies?: Record<string, string>;
  shop_address?: { city?: string; state?: string; formatted?: string } | null;
  recent_products: { id: string; name: string; price: number; image: string | null }[];
  recent_posts: {
    id: string;
    caption: string;
    media: { url: string; type: string; alt_text: string | null }[];
    likes_count: number;
    comments_count: number;
    created_at: string;
  }[];
}

export interface ShopProduct {
  id: string;
  name: string;
  price: number;
  compare_at_price?: number | null;
  seller_id: number;
  status?: string;
  stock?: number;
  average_rating?: number;
  images?: { is_featured: boolean; sort_order: number; media?: { original_url?: string; thumbnail_url?: string } }[];
}

export interface Tier {
  key: string;
  name: string;
  stars: number;
  color_hex: string;
  points_to_next_tier?: number | null;
  progress_to_next?: number;
}

export interface Badge {
  slug: string;
  name: string;
  description?: string;
  icon?: string;
  priority?: number;
  earned_at?: string;
}

export interface BadgeProgress {
  slug: string;
  name: string;
  description: string;
  category: string;
  audience: string;
  priority: number;
  earned: boolean;
  progress: number;
  awarded_at: string | null;
  icon_url: string | null;
}

export interface TierDef {
  tier: string;
  name: string;
  color_hex: string;
  min_lifetime_points: number;
  star_count: number;
}

export interface GamificationMe {
  user_id: string;
  available_points: number;
  lifetime_points: number;
  weekly_points: number;
  badges_earned: number;
  badges_total: number;
  opt_out_leaderboard: boolean;
  streak: { active_today: boolean; days: number; longest: number; last_active_date: string | null };
  tier: Tier;
  weekly_rank?: { rank: number | null; out_of: number; scope: string } | null;
}

export interface GamificationProfile {
  user_id: string;
  lifetime_points: number;
  tier: Tier;
  badges: Badge[];
}

export interface LeaderboardRow {
  rank: number;
  user_id: string;
  username: string;
  profile_picture: string | null;
  points: number;
  tier: string;
  stars: number;
}

export interface Leaderboard {
  items: LeaderboardRow[];
  period: string;
  scope: string;
  your_rank?: { rank: number | null; points: number; out_of: number } | null;
}

export interface PointsEntry {
  id: number;
  delta: number;
  balance_after: number;
  reason: string;
  created_at: string;
}

export interface PointsHistory {
  items: PointsEntry[];
  next_cursor: string | null;
}

export type ReportableType = 'post' | 'product' | 'comment' | 'user' | 'chat_message';
export type ReportReason =
  | 'spam'
  | 'scam_or_fraud'
  | 'counterfeit'
  | 'illegal_item'
  | 'harassment'
  | 'hate_speech'
  | 'nudity'
  | 'violence'
  | 'other';

/** Same list, wording and per-type filtering as the mobile report sheet. */
export const REPORT_REASONS: { value: ReportReason; label: string; hint: string; appliesTo?: ReportableType[] }[] = [
  { value: 'spam', label: 'Spam or misleading', hint: 'Repetitive, fake, or not what it claims to be' },
  { value: 'scam_or_fraud', label: 'Scam or fraud', hint: 'Trying to take money or details dishonestly' },
  { value: 'counterfeit', label: 'Counterfeit item', hint: 'Fake or knock-off goods', appliesTo: ['product', 'post'] },
  { value: 'illegal_item', label: 'Prohibited item', hint: "Something that can't be sold here", appliesTo: ['product', 'post'] },
  { value: 'harassment', label: 'Harassment or bullying', hint: 'Targeting or intimidating someone' },
  { value: 'hate_speech', label: 'Hate speech', hint: 'Attacks a group or identity' },
  { value: 'nudity', label: 'Nudity or sexual content', hint: 'Explicit images or text' },
  { value: 'violence', label: 'Violence or harm', hint: 'Threats, or graphic content' },
  { value: 'other', label: 'Something else', hint: 'Tell us in your own words' },
];

export interface BlockedUser {
  user_id: string;
  username: string;
  profile_picture: string | null;
  blocked_at: string | null;
}

/** "daily_first_login" → "Daily first login". */
export function humanizeReason(reason: string): string {
  const s = reason.replace(/_/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function shopProductImage(p: ShopProduct): string | undefined {
  const img = [...(p.images ?? [])].sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || a.sort_order - b.sort_order)[0];
  return img?.media?.original_url ?? img?.media?.thumbnail_url;
}
