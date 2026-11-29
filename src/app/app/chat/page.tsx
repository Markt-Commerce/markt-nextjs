import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { getForwardedCookie } from '@/lib/api/session';
import { listChatRooms } from '@/lib/api/chat';
import { safeFetch } from '@/lib/api/safe';
import { compactAge } from '@/lib/types/feed';
import { cn } from '@/lib/cn';
import { Avatar } from '@/components/feed/Avatar';
import { EmptyState, MButton, SearchField } from '@/components/m';
import { Screen } from '@/components/m/Screen';
import styles from './messages.module.css';

/** Mobile app/(tabs)/messages.tsx. */
export default async function ChatOverviewPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q?.trim().toLowerCase() ?? '';
  const cookie = await getForwardedCookie();
  const data = await safeFetch(() => listChatRooms(cookie), { rooms: [] });
  const rooms = data.rooms.filter(
    (r) => !q || `${r.other_user.username} ${r.product?.name ?? ''} ${r.last_message?.content ?? ''}`.toLowerCase().includes(q)
  );

  return (
    <Screen label="Messages">
      <div className={styles.head}>
        <h1>Messages</h1>
        <SearchField placeholder="Search conversations" defaultValue={q || undefined} className={styles.search} />
      </div>

      {rooms.length === 0 ? (
        <EmptyState
          icon={MessageCircle}
          title={q ? 'No conversations match' : 'No messages yet'}
          body={q ? 'Try a different name or product.' : 'Chat with a seller from any product, shop or request — conversations show up here.'}
          action={q ? undefined : <MButton href="/app/chat/start">Start a chat</MButton>}
        />
      ) : (
        <ul className={styles.list}>
          {rooms.map((room) => {
            const unread = room.unread_count > 0;
            return (
              <li key={room.id}>
                <Link href={`/app/chat/${room.id}`} className={styles.row}>
                  <span className={styles.avatar}>
                    <Avatar src={room.other_user.profile_picture} name={room.other_user.username} size={56} className={styles.avatarSquare} />
                    {unread && <span className={styles.unreadDot} aria-label={`${room.unread_count} unread`} />}
                  </span>
                  <span className={styles.body}>
                    <span className={styles.top}>
                      <strong>{room.other_user.username}</strong>
                      {room.last_message_at && <span className={cn(styles.time, unread && styles.timeUnread)}>{compactAge(room.last_message_at)}</span>}
                    </span>
                    {room.product && <span className={styles.product}>Re: {room.product.name}</span>}
                    <span className={cn(styles.preview, unread && styles.previewUnread)}>{room.last_message?.content ?? 'No messages yet'}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Screen>
  );
}
