import { Suspense, type ReactNode } from 'react';
import Link from 'next/link';
import { Bell, Search, ShoppingCart } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ComposeModal } from './compose/ComposeModal';
import { ComposeFab, PostButton } from './compose/PostButton';
import { requireSession, getForwardedCookie } from '@/lib/api/session';
import { apiFetch } from '@/lib/api/client';
import { getBusinessConfig } from '@/lib/api/business';
import { getAppMode } from '@/lib/business-mode';
import { UserMenu } from './user-menu';
import { RailNav, BottomNav, type BadgeCounts, type BusinessNavOptions } from './nav';
import { ModeSwitch } from './mode-switch';
import { CartFab } from './cart-fab';
import styles from './layout.module.css';

async function getBadgeCounts(cookie: string | undefined): Promise<BadgeCounts> {
  if (!cookie) return { cart: 0, notifications: 0, messages: 0 };

  const [cart, notifications, messages] = await Promise.all([
    apiFetch<{ item_count: number }>('/cart/summary', { cookie, cache: 'no-store' })
      .then((r) => r.item_count)
      .catch(() => 0),
    apiFetch<{ count: number }>('/notifications/unread/count', { cookie, cache: 'no-store' })
      .then((r) => r.count)
      .catch(() => 0),
    // Conversations waiting, not messages waiting — same as the mobile badge.
    apiFetch<{ rooms: { unread_count: number }[] }>('/chats/rooms', { cookie, cache: 'no-store' })
      .then((r) => r.rooms.filter((room) => room.unread_count > 0).length)
      .catch(() => 0),
  ]);

  return { cart, notifications, messages };
}

/**
 * X-style shell: a sticky left rail (icons + labels on wide screens, icons
 * only on laptops), and the page in the remaining space. Pages that want a
 * timeline + right rail (Home, Communities) lay that out themselves. Below
 * 1024px the rail becomes a top bar + bottom tab bar, like the mobile app.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireSession();
  const isSeller = user.current_role === 'seller';
  const cookie = await getForwardedCookie();
  const [counts, businessConfig, mode] = await Promise.all([getBadgeCounts(cookie), getBusinessConfig(), getAppMode()]);
  const { features } = businessConfig;
  const business: BusinessNavOptions = {
    enabled: features.enabled,
    mode,
    discovery: features.discovery_enabled,
    procurement: features.procurement_enabled,
    subscriptions: features.subscriptions_enabled,
    canSell: user.is_seller,
  };

  return (
    <div className={styles.shell}>
      <header className={styles.mobileBar}>
        <Link href="/app/home" className={styles.mobileLogo} aria-label="Markt home">
          <BrandLogo variant="horizontal" className={styles.mobileLogoMark} />
        </Link>
        <div className={styles.mobileActions}>
          {features.enabled && (
            <span className={styles.mobileMode}>
              <ModeSwitch mode={mode} />
            </span>
          )}
          <Link href="/app/marketplace/search" className={styles.iconButton} aria-label="Search">
            <Search size={20} />
          </Link>
          {!isSeller && (
            <Link href="/app/cart" className={styles.iconButton} aria-label="Cart">
              <ShoppingCart size={20} />
              {counts.cart > 0 && <span className={styles.badge}>{counts.cart}</span>}
            </Link>
          )}
          <Link href="/app/notifications" className={styles.iconButton} aria-label="Notifications">
            <Bell size={20} />
            {counts.notifications > 0 && <span className={styles.badge}>{counts.notifications}</span>}
          </Link>
          <UserMenu
            variant="compact"
            displayName={user.username}
            username={user.username}
            role={user.current_role}
            avatarUrl={user.profile_picture_url}
            businessMode={features.enabled ? mode : undefined}
          />
        </div>
      </header>

      <div className={styles.frame}>
        <aside className={styles.rail}>
          <div className={styles.railInner}>
            <Link href="/app/home" className={styles.railLogo} aria-label="Markt home">
              <BrandLogo variant="lockup" className={styles.railLogoStacked} />
              <BrandLogo variant="horizontal" className={styles.railLogoWide} />
            </Link>

            <RailNav counts={counts} isSeller={isSeller} business={business} userId={user.id} />

            <PostButton />

            {features.enabled && (
              <div className={styles.railMode}>
                <ModeSwitch mode={mode} />
              </div>
            )}

            <div className={styles.railFoot}>
              <UserMenu displayName={user.username} username={user.username} role={user.current_role} avatarUrl={user.profile_picture_url} />
            </div>
          </div>
        </aside>

        <main className={styles.main}>{children}</main>
      </div>

      <ComposeFab />
      <CartFab count={counts.cart} isBuyer={!isSeller} />
      <BottomNav counts={counts} isSeller={isSeller} business={business} userId={user.id} />
      {/* useSearchParams (for ?compose=) needs a Suspense boundary. */}
      <Suspense fallback={null}>
        <ComposeModal viewer={{ username: user.username, avatarUrl: user.profile_picture_url, role: user.current_role }} />
      </Suspense>
    </div>
  );
}
