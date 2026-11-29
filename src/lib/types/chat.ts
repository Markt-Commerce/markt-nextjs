export interface UserBasic {
  id: string;
  username: string;
  is_seller: boolean;
  profile_picture?: string | null;
}

export interface ProductBasic {
  id: string;
  name: string;
  price: number;
  image?: string | null;
}

export interface LastMessagePreview {
  id: number;
  sender_id: string;
  content: string;
  message_type: string;
  created_at: string;
}

export interface ChatRoomListItem {
  id: number;
  other_user: UserBasic;
  product?: ProductBasic | null;
  last_message?: LastMessagePreview | null;
  last_message_at?: string | null;
  unread_count: number;
}

export interface ChatRoomList {
  rooms: ChatRoomListItem[];
}

/** What the backend puts in `message_data`, by message type (all optional). */
export interface ChatMessageData {
  /** image / video */
  url?: string;
  image_url?: string;
  video_url?: string;
  /** product (and product-scoped discounts) */
  product_id?: string;
  product?: { id: string; name: string; price: number; image_url?: string | null } | null;
  product_name?: string | null;
  /** a shared buyer request */
  request_id?: string;
  request?: { title?: string; description?: string; budget?: number } | null;
  /** discount */
  discount_id?: number;
  discount_type?: 'percentage' | 'fixed_amount' | string;
  discount_value?: number;
  expires_at?: string | null;
  minimum_order_amount?: number | null;
  discount_message?: string | null;
  status?: string | null;
  /** Reactions, when the list endpoint includes them (markt_python#178). */
  reactions?: ReactionSummary[];
  [key: string]: unknown;
}

export type ChatMessageType = 'text' | 'image' | 'video' | 'product' | 'offer' | 'discount';

export interface ChatMessage {
  id: number;
  room_id: number;
  sender_id: string;
  sender: UserBasic;
  content: string;
  message_type: ChatMessageType | string;
  message_data?: ChatMessageData | null;
  /** Price offer messages carry the offer inline. */
  offer?: { id?: number; price?: number; offer_amount?: number; message?: string | null; status?: string } | null;
  is_read: boolean;
  created_at: string;
}

export interface ReactionSummary {
  reaction_type: string;
  count: number;
  has_reacted: boolean;
}

/** The reactions mobile offers in its picker (utils/reactions COMMON_REACTIONS). */
export const COMMON_REACTIONS = ['HEART', 'THUMBS_UP', 'FIRE', 'STAR', 'CLAP', 'ROCKET'] as const;

export interface RoomDiscount {
  id: number;
  status: string;
}

export interface ChatMessageList {
  messages: ChatMessage[];
}
