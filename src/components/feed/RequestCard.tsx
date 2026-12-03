'use client';

import Link from 'next/link';
import { useTransition } from 'react';
import { MessageSquare } from 'lucide-react';
import type { BuyerRequest } from '@/lib/types/request';
import { cn } from '@/lib/cn';
import { chatAboutRequestAction } from '@/app/app/home/actions';
import { Avatar } from './Avatar';
import styles from './feed.module.css';

/** "3d left" — urgency reads better than a date (mobile formatDeadline). */
function deadline(expires?: string): string | null {
  if (!expires) return null;
  const ms = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(expires) ? expires : `${expires}Z`).getTime() - Date.now();
  if (Number.isNaN(ms)) return null;
  if (ms <= 0) return 'Expired';
  const days = Math.floor(ms / 86_400_000);
  if (days >= 7) return `${Math.floor(days / 7)}w left`;
  if (days >= 1) return `${days}d left`;
  const hours = Math.floor(ms / 3_600_000);
  return hours >= 1 ? `${hours}h left` : 'Ends soon';
}

/** Port of mobile components/requestDisplayComponent. */
export function RequestCard({ request: req, viewerId, canMessage }: { request: BuyerRequest; viewerId: string; canMessage: boolean }) {
  const [pending, start] = useTransition();
  const left = deadline(req.expires_at);
  const isOpen = req.status === 'OPEN' && left !== 'Expired';
  const status = left === 'Expired' && req.status === 'OPEN' ? 'Expired' : req.status.charAt(0) + req.status.slice(1).toLowerCase();
  const isOwn = req.user_id === viewerId;

  return (
    <article className={styles.request}>
      <Link href={`/app/requests/${req.id}`} className={styles.requestLink} aria-label={`Request: ${req.title}`}>
        <span className={styles.requestWho}>
          <Avatar src={req.user?.profile_picture_url} name={req.user?.username} size={28} />
          <span className={styles.requestWhoText}>
            <strong>{req.user?.username || 'Unknown buyer'}</strong>
            {left && left !== 'Expired' ? `  ·  ${left}` : ''}
          </span>
          <span className={cn(styles.requestStatus, isOpen && styles.requestStatusOpen)}>{status}</span>
        </span>
        <span className={styles.requestTitle}>{req.title || 'Untitled request'}</span>
        {req.description && <span className={styles.requestDesc}>{req.description}</span>}
      </Link>
      <div className={styles.requestFoot}>
        <span className={styles.requestBudget}>
          <small>Budget</small>₦{(req.budget ?? 0).toLocaleString('en-NG')}
        </span>
        {canMessage && !isOwn && (
          <button
            type="button"
            className={styles.requestMessage}
            disabled={pending}
            onClick={() => start(async () => void (await chatAboutRequestAction(req.user_id, req.id)))}
            aria-label={`Message ${req.user?.username || 'buyer'} about this request`}
          >
            <MessageSquare size={14} strokeWidth={2.2} /> {pending ? 'Opening…' : 'Message'}
          </button>
        )}
      </div>
    </article>
  );
}
