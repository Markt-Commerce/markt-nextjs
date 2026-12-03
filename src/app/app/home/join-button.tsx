'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/cn';
import { setNicheMembershipAction } from './actions';
import styles from './home.module.css';

/**
 * Mobile's two Join controls:
 * - `pill` (discoverNiches rows): h-9 rounded-full — ink "Join", sunken "Joined"
 * - `block` (niche page): h-11 rounded-xl full width — brand "Join community", sunken "Joined"
 */
export function JoinButton({
  nicheId,
  joined: initial,
  variant = 'pill',
  name,
}: {
  nicheId: string;
  joined: boolean;
  variant?: 'pill' | 'block';
  /** For the accessible label ("Join Ibadan Foodies"). */
  name?: string;
  /** @deprecated kept for older call sites */
  size?: 'sm' | 'md';
}) {
  const router = useRouter();
  const [joined, setJoined] = useState(initial);
  const [pending, startTransition] = useTransition();

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !joined;
    setJoined(next);
    startTransition(async () => {
      const { ok } = await setNicheMembershipAction(nicheId, next);
      if (!ok) setJoined(!next);
      // Tabs and the rail list are server-rendered from membership.
      else router.refresh();
    });
  };

  return (
    <button
      type="button"
      className={cn(variant === 'block' ? styles.joinBlock : styles.joinPill, joined && styles.joinOn)}
      onClick={onClick}
      disabled={pending}
      aria-pressed={joined}
      aria-label={name ? `${joined ? 'Leave' : 'Join'} ${name}` : undefined}
      title={joined ? 'Leave' : undefined}
    >
      {joined ? 'Joined' : variant === 'block' ? 'Join community' : 'Join'}
    </button>
  );
}
