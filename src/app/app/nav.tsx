'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Bookmark,
  Building2,
  FileText,
  ClipboardList,
  Crown,
  CreditCard,
  HelpCircle,
  Home,
  ImagePlus,
  LayoutDashboard,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Newspaper,
  Package,
  Receipt,
  Search,
  Settings,
  ShoppingBag,
  Star,
  Store,
  Tag,
  Trophy,
  UserCircle,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import type { AppMode } from '@/lib/business-mode';
import { effectiveMode } from './mode-switch';
import styles from './layout.module.css';

type BadgeKey = 'cart' | 'messages' | 'notifications';

interface NavLinkDef {
  href: string;
  icon: LucideIcon;
  label: string;
  badgeKey?: BadgeKey;
}

// --- Markt Business ---------------------------------------------------------
// Which of these show is decided by the backend's business config and by
// which Markt accounts the user has (selling needs a seller account), never
// by a flag kept here.
export interface BusinessNavOptions {
  /** Business mode is switched on in the backend. */
  enabled: boolean;
  /** The user's remembered mode; business pages override it. */
  mode: AppMode;
  discovery: boolean;
  procurement: boolean;
  subscriptions: boolean;
  canSell: boolean;
}

export type BadgeCounts = Record<BadgeKey, number>;

interface NavProps {
  counts: BadgeCounts;
  isSeller: boolean;
  business: BusinessNavOptions;
  userId: string;
}

/**
 * The X-style primary rail: the handful of places people actually go, in the
 * order they go there. Everything secondary lives under "More".
 */
function consumerLinks(isSeller: boolean, userId: string): NavLinkDef[] {
  return [
    { href: '/app/home', icon: Home, label: 'Home' },
    { href: '/app/marketplace', icon: Search, label: 'Explore' },
    { href: '/app/shops', icon: Store, label: 'Shops' },
    { href: '/app/communities', icon: Users, label: 'Communities' },
    { href: '/app/notifications', icon: Bell, label: 'Notifications', badgeKey: 'notifications' },
    { href: '/app/chat', icon: MessageCircle, label: 'Messages', badgeKey: 'messages' },
    // Mobile's Orders tab: cart + orders, badged with the cart count for buyers.
    { href: '/app/orders', icon: ShoppingBag, label: 'Orders', ...(isSeller ? {} : { badgeKey: 'cart' as const }) },
    { href: '/app/requests', icon: FileText, label: 'Requests' },
    ...(isSeller ? [{ href: '/app/offers', icon: Tag, label: 'My Offers' }] : []),
    { href: `/app/u/${encodeURIComponent(userId)}`, icon: UserCircle, label: 'Profile' },
  ];
}

function moreLinks(isSeller: boolean, inBusiness: boolean): NavLinkDef[] {
  return [
    ...(inBusiness ? [] : [{ href: '/app/dashboard', icon: LayoutDashboard, label: 'Dashboard' }]),
    { href: '/app/rewards', icon: Trophy, label: 'Rewards' },
    ...(isSeller ? [] : [{ href: '/app/favorites', icon: Bookmark, label: 'Saved items' }]),
    { href: '/app/profile', icon: UserCircle, label: 'Account' },
    { href: '/app/community/my-posts', icon: Newspaper, label: 'My posts' },
    { href: '/app/payments', icon: CreditCard, label: 'Payment history' },
    { href: '/app/reviews', icon: Star, label: 'My reviews' },
    ...(isSeller ? [{ href: '/app/media', icon: ImagePlus, label: 'Media library' }] : []),
    { href: '/app/settings', icon: Settings, label: 'Settings' },
    { href: '/app/support', icon: HelpCircle, label: 'Help & Support' },
    { href: '/app/contact', icon: Mail, label: 'Contact us' },
  ];
}

function businessLinks(opts: BusinessNavOptions): NavLinkDef[] {
  return [
    { href: '/app/business', icon: LayoutDashboard, label: 'Business' },
    ...(opts.discovery ? [{ href: '/app/business/discover', icon: Search, label: 'Discover' }] : []),
    ...(opts.canSell ? [{ href: '/app/business/products', icon: Package, label: 'Products' }] : []),
    ...(opts.procurement ? [{ href: '/app/business/procurement', icon: ClipboardList, label: 'Procurement' }] : []),
    { href: '/app/orders', icon: Receipt, label: 'Orders' },
    { href: '/app/chat', icon: MessageCircle, label: 'Messages', badgeKey: 'messages' as const },
    { href: '/app/notifications', icon: Bell, label: 'Notifications', badgeKey: 'notifications' as const },
    { href: '/app/business/profile', icon: Building2, label: 'Business Profile' },
    ...(opts.subscriptions ? [{ href: '/app/business/subscription', icon: Crown, label: 'Subscription' }] : []),
  ];
}

function bottomLinks(isSeller: boolean, inBusiness: boolean, opts: BusinessNavOptions): NavLinkDef[] {
  if (inBusiness) {
    return [
      { href: '/app/business', icon: LayoutDashboard, label: 'Business' },
      ...(opts.discovery ? [{ href: '/app/business/discover', icon: Search, label: 'Discover' }] : []),
      ...(opts.procurement ? [{ href: '/app/business/procurement', icon: ClipboardList, label: 'Requests' }] : []),
      { href: '/app/chat', icon: MessageCircle, label: 'Chat', badgeKey: 'messages' },
      { href: '/app/orders', icon: Receipt, label: 'Orders' },
    ];
  }
  // The mobile tab bar, in its order: Home · Search · Orders · Chat · Requests.
  return [
    { href: '/app/home', icon: Home, label: 'Home' },
    { href: '/app/marketplace/search', icon: Search, label: 'Search' },
    { href: '/app/orders', icon: ShoppingBag, label: 'Orders', ...(isSeller ? {} : { badgeKey: 'cart' as const }) },
    { href: '/app/chat', icon: MessageCircle, label: 'Chat', badgeKey: 'messages' },
    { href: '/app/requests', icon: FileText, label: 'Requests' },
  ];
}

/** Business nav shows when business mode is on and the user is in it. */
export function useInBusinessMode(business: BusinessNavOptions): boolean {
  const pathname = usePathname();
  return business.enabled && effectiveMode(business.mode, pathname) === 'business';
}

/**
 * The single href that should read as active — the LONGEST one that matches,
 * so nested routes light exactly one entry. Pages with no nav entry of their
 * own borrow the entry they're reached from.
 */
function activeHref(rawPathname: string, hrefs: string[]): string | null {
  let pathname = rawPathname;
  if (/^\/app\/business\/(listings|businesses)\//.test(pathname)) pathname = '/app/business/discover';
  else if (pathname.startsWith('/app/community/post/') || pathname.startsWith('/app/community/social-feed')) pathname = '/app/home';
  else if (pathname.startsWith('/app/rewards')) pathname = '/app/rewards';
  let best: string | null = null;
  for (const href of hrefs) {
    if (pathname === href || pathname.startsWith(`${href}/`)) {
      if (best === null || href.length > best.length) best = href;
    }
  }
  return best;
}

function badgeText(n: number) {
  return n > 99 ? '99+' : String(n);
}

export function RailNav({ counts, isSeller, business, userId }: NavProps) {
  const pathname = usePathname();
  const inBusiness = useInBusinessMode(business);
  const primary = inBusiness ? businessLinks(business) : consumerLinks(isSeller, userId);
  const more = moreLinks(isSeller, inBusiness);
  const active = activeHref(pathname, [...primary, ...more].map((l) => l.href));
  const moreActive = !!active && more.some((l) => l.href === active);

  return (
    <nav className={styles.railNav} aria-label="Primary">
      {primary.map((def) => {
        const badge = def.badgeKey ? counts[def.badgeKey] : 0;
        const isActive = active === def.href;
        return (
          <Link
            key={def.href}
            href={def.href}
            className={cn(styles.railLink, isActive && styles.railLinkActive)}
            aria-current={isActive ? 'page' : undefined}
            title={def.label}
          >
            <span className={styles.railIcon}>
              <def.icon size={26} strokeWidth={isActive ? 2.4 : 1.8} />
              {badge > 0 && <span className={styles.railBadge}>{badgeText(badge)}</span>}
            </span>
            <span className={styles.railLabel}>{def.label}</span>
          </Link>
        );
      })}
      <MoreMenu links={more} active={active} highlighted={moreActive} />
    </nav>
  );
}

function MoreMenu({ links, active, highlighted }: { links: NavLinkDef[]; active: string | null; highlighted: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={styles.moreWrap} ref={ref}>
      <button
        type="button"
        className={cn(styles.railLink, highlighted && styles.railLinkActive)}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        title="More"
      >
        <span className={styles.railIcon}>
          <MoreHorizontal size={26} strokeWidth={1.8} className={styles.moreIcon} />
        </span>
        <span className={styles.railLabel}>More</span>
      </button>
      {open && (
        <div className={styles.popover} role="menu">
          {links.map((def) => (
            <Link
              key={def.href}
              href={def.href}
              role="menuitem"
              onClick={() => setOpen(false)}
              className={cn(styles.popoverItem, active === def.href && styles.popoverItemActive)}
            >
              <def.icon size={18} /> {def.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function BottomNav({ counts, isSeller, business }: Omit<NavProps, 'userId'> & { userId?: string }) {
  const pathname = usePathname();
  const inBusiness = useInBusinessMode(business);
  const links = bottomLinks(isSeller, inBusiness, business);
  const active = activeHref(pathname, links.map((l) => l.href));

  return (
    <nav className={styles.bottomNav} aria-label="Primary">
      {links.map((def) => {
        const badge = def.badgeKey ? counts[def.badgeKey] : 0;
        const isActive = active === def.href;
        return (
          <Link
            key={def.href}
            href={def.href}
            className={cn(styles.bottomNavLink, isActive && styles.bottomNavLinkActive)}
            aria-current={isActive ? 'page' : undefined}
          >
            <span className={styles.railIcon}>
              <def.icon size={22} strokeWidth={isActive ? 2.3 : 1.7} />
              {badge > 0 && <span className={styles.railBadge}>{badgeText(badge)}</span>}
            </span>
            <span>{def.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
