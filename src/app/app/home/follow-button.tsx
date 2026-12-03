'use client';

import { useState, useTransition } from 'react';
import { cn } from '@/lib/cn';
import { toggleFollowAction } from '../community/actions';
import styles from './home.module.css';

export function FollowButton({ userId, following: initial = false }: { userId: string; following?: boolean }) {
  const [following, setFollowing] = useState(initial);
  const [, startTransition] = useTransition();

  const onClick = () => {
    const next = !following;
    setFollowing(next);
    startTransition(() => toggleFollowAction(userId, !next));
  };

  return (
    <button type="button" className={cn(styles.followBtn, following && styles.followBtnOn)} onClick={onClick} aria-pressed={following}>
      <span className={styles.joinLabel}>{following ? 'Following' : 'Follow'}</span>
      {following && <span className={styles.leaveLabel}>Unfollow</span>}
    </button>
  );
}
