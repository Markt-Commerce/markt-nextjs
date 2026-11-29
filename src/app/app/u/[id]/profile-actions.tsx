'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ContentMenu } from '@/components/feed/ContentMenu';
import { FollowButton } from '../../home/follow-button';
import styles from './profile.module.css';

export function ProfileActions({ userId, username, isSelf, following }: { userId: string; username: string; isSelf: boolean; following: boolean }) {
  const router = useRouter();
  if (isSelf) {
    return (
      <div className={styles.actions}>
        <Link href="/app/profile" className={styles.editBtn}>
          Edit profile
        </Link>
      </div>
    );
  }
  return (
    <div className={styles.actions}>
      <div className={styles.menuRing}>
        <ContentMenu
          target={{ type: 'user', id: userId, path: `/app/u/${encodeURIComponent(userId)}`, authorId: userId, authorName: username, isOwn: false }}
          onBlocked={() => router.push('/app/home')}
        />
      </div>
      <FollowButton userId={userId} following={following} />
    </div>
  );
}
