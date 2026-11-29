import 'server-only';
import { apiFetch } from './client';
import type { ChatMessage, ChatMessageList, ChatRoomList, ReactionSummary, RoomDiscount } from '@/lib/types/chat';

export async function listChatRooms(cookie: string | undefined): Promise<ChatRoomList> {
  return apiFetch<ChatRoomList>('/chats/rooms', { cookie, cache: 'no-store' });
}

export async function getOrCreateRoom(
  args: { buyerId: string; sellerId: string; productId?: string; requestId?: string },
  cookie: string | undefined
): Promise<{ id: number }> {
  return apiFetch<{ id: number }>('/chats/rooms', {
    method: 'POST',
    cookie,
    body: { buyer_id: args.buyerId, seller_id: args.sellerId, product_id: args.productId, request_id: args.requestId },
  });
}

export async function listMessages(roomId: number, cookie: string | undefined): Promise<ChatMessageList> {
  return apiFetch<ChatMessageList>(`/chats/rooms/${roomId}/messages?per_page=100`, { cookie, cache: 'no-store' });
}

export async function sendMessage(roomId: number, content: string, cookie: string | undefined): Promise<void> {
  await apiFetch(`/chats/rooms/${roomId}/messages`, { method: 'POST', cookie, body: { content } });
}

export async function markMessagesRead(roomId: number, cookie: string | undefined): Promise<void> {
  await apiFetch(`/chats/rooms/${roomId}/read`, { method: 'POST', cookie });
}

/** Any message type the API accepts (text, image, product, offer) with its data. */
export async function sendChatMessage(
  roomId: number,
  body: { content: string; message_type: 'text' | 'image' | 'video' | 'product' | 'offer'; message_data?: Record<string, unknown> },
  cookie: string | undefined
): Promise<ChatMessage> {
  return apiFetch<ChatMessage>(`/chats/rooms/${roomId}/messages`, { method: 'POST', cookie, body });
}

export async function getReactions(messageId: number, cookie: string | undefined): Promise<ReactionSummary[]> {
  const res = await apiFetch<ReactionSummary[] | { data?: ReactionSummary[] }>(`/chats/messages/${messageId}/reactions`, { cookie, cache: 'no-store' });
  const list = Array.isArray(res) ? res : (res.data ?? []);
  return list.filter((r) => r.count > 0);
}

export async function addReaction(messageId: number, type: string, cookie: string | undefined): Promise<void> {
  await apiFetch(`/chats/messages/${messageId}/reactions`, { method: 'POST', cookie, body: { reaction_type: type } });
}

export async function removeReaction(messageId: number, type: string, cookie: string | undefined): Promise<void> {
  await apiFetch(`/chats/messages/${messageId}/reactions/${encodeURIComponent(type)}`, { method: 'DELETE', cookie });
}

/** Live discount statuses for a room — a message only holds the status it was sent with. */
export async function listRoomDiscounts(roomId: number, cookie: string | undefined): Promise<RoomDiscount[]> {
  const res = await apiFetch<{ discounts?: RoomDiscount[] } | RoomDiscount[]>(`/chats/rooms/${roomId}/discounts`, { cookie, cache: 'no-store' });
  return Array.isArray(res) ? res : (res.discounts ?? []);
}

export async function createRoomDiscount(
  roomId: number,
  body: {
    discount_type: 'percentage' | 'fixed_amount';
    discount_value: number;
    expires_at: string;
    minimum_order_amount?: number;
    product_id?: string;
    discount_message?: string;
  },
  cookie: string | undefined
): Promise<void> {
  await apiFetch(`/chats/rooms/${roomId}/discounts`, { method: 'POST', cookie, body });
}

export async function respondToDiscount(discountId: number, response: 'accepted' | 'rejected', cookie: string | undefined): Promise<void> {
  await apiFetch(`/chats/discounts/${discountId}/respond`, { method: 'POST', cookie, body: { response } });
}

/** Accept or reject a price offer (markt_python#178: POST /chats/offers/<id>/respond). */
export async function respondToOffer(offerId: number, response: 'accept' | 'reject', cookie: string | undefined): Promise<void> {
  await apiFetch(`/chats/offers/${offerId}/respond`, { method: 'POST', cookie, body: { response } });
}
