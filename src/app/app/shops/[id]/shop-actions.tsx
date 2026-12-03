'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Check, MessageCircle, Share } from 'lucide-react';
import { ContentMenu } from '@/components/feed/ContentMenu';
import { useCopyLink } from '@/components/feed/card-hooks';
import { cn } from '@/lib/cn';
import { chatWithSellerAction } from '../../home/actions';
import { toggleFollowAction } from '../../community/actions';
import { openCompose } from '../../compose/compose-store';
import styles from './shop.module.css';

/** Header right: Share + "…" (mobile shopDetails header). */
export function ShopHeaderActions({ shopId, shopUserId, username, isOwn }: { shopId: number; shopUserId: string; username: string; isOwn: boolean }) {
  const router = useRouter();
  const { copied, copy } = useCopyLink(`/app/shops/${shopId}`);
  return (
    <div className={styles.headerActions}>
      <button type="button" className={styles.headerBtn} onClick={copy} aria-label="Share shop" title={copied ? 'Link copied' : 'Copy link'}>
        {copied ? <Check size={22} /> : <Share size={22} />}
      </button>
      <ContentMenu
        target={{ type: 'user', id: shopUserId, path: `/app/shops/${shopId}`, authorId: shopUserId, authorName: username, isOwn, profileHref: `/app/u/${encodeURIComponent(shopUserId)}` }}
        onBlocked={() => router.push('/app/shops')}
      />
    </div>
  );
}

/** Mobile's action row: a full-width Follow (h-12), plus Message on web for buyers. */
export function ShopActions({
  shopUserId,
  isOwn,
  canFollow,
  following: initial,
  canChat,
}: {
  shopUserId: string;
  isOwn: boolean;
  canFollow: boolean;
  following: boolean;
  canChat: boolean;
}) {
  const [following, setFollowing] = useState(initial);
  const [followPending, startFollow] = useTransition();
  const [chatPending, startChat] = useTransition();
  const [error, setError] = useState('');

  if (isOwn) {
    return (
      <div className={styles.actions}>
        <button type="button" className={cn(styles.actionBtn, styles.actionPrimary)} onClick={() => openCompose('product')}>
          Add product
        </button>
        <a href="/app/profile" className={cn(styles.actionBtn, styles.actionSecondary)}>
          Edit shop
        </a>
      </div>
    );
  }

  return (
    <div className={styles.actions}>
      {canFollow && (
        <button
          type="button"
          className={cn(styles.actionBtn, following ? styles.actionSecondary : styles.actionPrimary)}
          disabled={followPending}
          aria-pressed={following}
          onClick={() => {
            const next = !following;
            setFollowing(next);
            startFollow(() => toggleFollowAction(shopUserId, !next));
          }}
        >
          {following ? 'Following' : 'Follow'}
        </button>
      )}
      {canChat && (
        <button
          type="button"
          className={cn(styles.actionBtn, styles.actionSecondary)}
          disabled={chatPending}
          title={error || undefined}
          onClick={() =>
            startChat(async () => {
              const res = await chatWithSellerAction(shopUserId);
              if (res?.error) setError(res.error);
            })
          }
        >
          <MessageCircle size={16} /> {chatPending ? 'Opening…' : 'Message'}
        </button>
      )}
    </div>
  );
}
