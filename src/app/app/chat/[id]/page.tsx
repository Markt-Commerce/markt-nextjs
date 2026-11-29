import Link from 'next/link';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { listChatRooms, listMessages } from '@/lib/api/chat';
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

        <Thread roomId={roomId} currentUserId={user.id} otherAvatar={other?.profile_picture ?? null} otherName={other?.username ?? ''} initialMessages={messagesData.messages} />
      </div>
    </Screen>
  );
}
