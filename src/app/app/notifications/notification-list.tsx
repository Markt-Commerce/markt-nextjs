'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { AlertTriangle, Bell, CheckCheck, Clipboard, CreditCard, Megaphone, MessageSquare, Package, Star, Truck, User } from 'lucide-react';
import { cn } from '@/lib/cn';
import { compactAge } from '@/lib/types/feed';
import { notificationActionUrl, type Notification } from '@/lib/types/notification';
import { ScreenHeader } from '@/components/m';
import { markReadAction } from './actions';
import styles from './alerts.module.css';

/** Same icon per type as mobile's notifications screen. */
const ICON_BY_TYPE: Record<string, typeof Bell> = {
  order_update: Package,
  order_placed: Package,
  order_cancelled: Package,
  cart_item_added: Package,
  shipment_update: Truck,
  delivery_failed: Truck,
  payment_success: CreditCard,
  payment_failed: CreditCard,
  refund_issued: CreditCard,
  product_review: Star,
  review_upvote: Star,
  promotional: Megaphone,
  request_offer: Clipboard,
  offer_accepted: Clipboard,
  offer_rejected: Clipboard,
  offer_withdrawn: Clipboard,
  request_closed: Clipboard,
  request_status_change: Clipboard,
  request_expired: Clipboard,
  new_request_match: Clipboard,
  fulfilment_request: Clipboard,
  post_like: MessageSquare,
  post_comment: MessageSquare,
  niche_invitation: MessageSquare,
  niche_post_approved: MessageSquare,
  niche_post_rejected: MessageSquare,
  new_follower: User,
  substitution_approval_required: AlertTriangle,
  thin_volume_delivery_choice: AlertTriangle,
  item_unfulfilled: AlertTriangle,
  system_alert: AlertTriangle,
  moderation_action: AlertTriangle,
};

export function NotificationList({ notifications }: { notifications: Notification[] }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [read, setRead] = useState<Set<number>>(() => new Set());
  const isUnread = (n: Notification) => !n.is_read && !read.has(n.id);
  const unreadIds = notifications.filter(isUnread).map((n) => n.id);

  const markAll = () => {
    setRead(new Set(notifications.map((n) => n.id)));
    startTransition(() => markReadAction(unreadIds));
  };

  const onOpen = (n: Notification) => {
    if (isUnread(n)) {
      setRead((s) => new Set(s).add(n.id));
      startTransition(() => markReadAction([n.id]));
    }
    const url = notificationActionUrl(n);
    if (url) router.push(url);
  };

  return (
    <>
      <ScreenHeader
        title="Alerts"
        back="/app/home"
        right={
          <button type="button" className={styles.markAll} onClick={markAll} disabled={unreadIds.length === 0} aria-label="Mark all as read" title="Mark all as read">
            <CheckCheck size={20} />
          </button>
        }
      />

      {notifications.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>
            <Bell size={30} />
          </span>
          <h2>You’re all caught up</h2>
          <p>Orders, offers, replies and new followers will show up here.</p>
        </div>
      ) : (
        <ul className={styles.list}>
          {notifications.map((n) => {
            const Icon = ICON_BY_TYPE[n.type] ?? Bell;
            const unread = isUnread(n);
            return (
              <li key={n.id}>
                <button type="button" className={cn(styles.row, unread && styles.rowUnread)} onClick={() => onOpen(n)}>
                  <span className={styles.icon}>
                    <Icon size={18} />
                  </span>
                  <span className={styles.body}>
                    <span className={styles.titleRow}>
                      <span className={styles.title}>{n.title || n.message}</span>
                      {unread && <span className={styles.dot} aria-label="Unread" />}
                    </span>
                    {n.title && <span className={styles.message}>{n.message}</span>}
                    <span className={styles.time} suppressHydrationWarning>{compactAge(n.created_at)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
