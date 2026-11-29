export interface UserSimple {
  id: string;
  username: string;
  profile_picture_url?: string;
}

export interface PostMedia {
  id: number;
  aspect_ratio?: string;
  media?: { id: number; original_url?: string; thumbnail_url?: string; media_type?: string; alt_text?: string | null };
}

export interface PostProduct {
  product_id: string;
  /** The card for the tagged product; null when it was deleted. */
  product?: { id: string; name: string; price: number; image_url?: string | null; shop_name?: string | null; is_available?: boolean } | null;
}

export interface Post {
  id: string;
  user_id: string;
  user?: UserSimple;
  caption?: string;
  like_count: number;
  comment_count: number;
  social_media?: PostMedia[];
  created_at: string;
}

export interface PostDetail extends Post {
  products?: PostProduct[];
  liked_by_me?: boolean;
  is_saved?: boolean;
  likes_count?: number;
  comments_count?: number;
  niche_context?: { niche_id: string; niche_name: string } | null;
  status?: 'draft' | 'active' | 'archived' | 'deleted';
}

export interface PostComment {
  id: number;
  post_id: string;
  user_id: string;
  user?: UserSimple;
  content: string;
  created_at: string;
}

export interface Pagination {
  page: number;
  per_page: number;
  total_items: number;
  total_pages: number;
}

export interface PostDetailSearchResult {
  items: PostDetail[];
  pagination: Pagination;
}

/** Lighter list shape (e.g. a user's own published posts). */
export interface PostList {
  items: Post[];
  pagination: Pagination;
}

/** Status actions the post-status endpoint accepts. */
export type PostStatusAction = 'publish' | 'archive' | 'unarchive' | 'delete';

export interface PostComments {
  items: PostComment[];
  pagination: Pagination;
}

export interface Story {
  id: string;
  user_id: string;
  user?: UserSimple;
  media_url: string;
  media_type: 'image' | 'video';
  created_at: string;
  expires_at: string;
}

export function postThumbnail(post: Post): string | undefined {
  const media = post.social_media?.[0]?.media;
  return media?.original_url ?? media?.thumbnail_url;
}
