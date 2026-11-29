import Link from 'next/link';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { getReactions, listChatRooms, listMessages, listRoomDiscounts } from '@/lib/api/chat';
import type { ReactionSummary } from '@/lib/types/chat';
import { safeFetch } from '@/lib/api/safe';
import { Avatar } from '@/components/feed/Avatar';
import { BackButton } from '@/components/feed/BackButton';
import { ContentMenu } from '@/components/feed/ContentMenu';
import { Screen } from '@/components/m/Screen';
import { Thread } from './thread';
import styles from './chat.module.css';

/** Mobile app/chat/[id].tsx → components/chat.tsx ChatScreen. */
export default async function ChatDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const roomId = Number(id);
  const cookie = await getForwardedCookie();
  const user = await requireSession();

  const [roomsData, messagesData] = await Promise.all([
    safeFetch(() => listChatRooms(cookie), { rooms: [] }),
    safeFetch(() => listMessages(roomId, cookie), { messages: [] }),
  ]);
  const room = roomsData.rooms.find((r) => r.id === roomId);
  // Reactions are per message on this API; load them for the recent ones
  // (mobile fetchReactionsForMessages does the same).
  const recent = messagesData.messages.filter((m) => m.id > 0).slice(-40);
  const [reactionPairs, discounts] = await Promise.all([
    Promise.all(recent.map(async (m) => [m.id, await safeFetch(() => getReactions(m.id, cookie), [])] as const)),
    safeFetch(() => listRoomDiscounts(roomId, cookie), []),
  ]);
  const reactions: Record<number, ReactionSummary[]> = Object.fromEntries(reactionPairs.filter(([, r]) => r.length > 0));
  const other = room?.other_user;

  return (
    <Screen label={other ? `Chat with ${other.username}` : 'Conversation'}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <BackButton fallback="/app/chat" />
          {other ? (
            <Link href={`/app/u/${encodeURIComponent(other.id)}`} className={styles.who}>
              <Avatar src={other.profile_picture} name={other.username} size={40} />
              <span className={styles.whoText}>
                <strong>{other.username}</strong>
                {other.is_seller && <small>Seller</small>}
              </span>
            </Link>
          ) : (
            <span className={styles.who}>
              <strong>Conversation</strong>
            </span>
          )}
          {other && (
            <ContentMenu
              target={{ type: 'user', id: other.id, path: `/app/chat/${roomId}`, authorId: other.id, authorName: other.username, isOwn: false, profileHref: `/app/u/${encodeURIComponent(other.id)}` }}
            />
          )}
        </header>

        {room?.product && (
          <Link href={`/app/marketplace/product/${room.product.id}`} className={styles.product}>
            {room.product.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={room.product.image} alt="" />
            ) : (
              <span className={styles.productImg} />
            )}
            <span>
              <small>About</small>
              <strong>{room.product.name}</strong>
            </span>
          </Link>
        )}

        <Thread
          roomId={roomId}
          currentUserId={user.id}
          role={user.current_role}
          otherUserId={other?.id}
          otherAvatar={other?.profile_picture ?? null}
          otherName={other?.username ?? ''}
          initialMessages={messagesData.messages}
          initialReactions={reactions}
          initialDiscounts={discounts}
        />
      </div>
    </Screen>
  );
}
