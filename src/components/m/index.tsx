/**
 * The web half of the mobile app's shared components — each one mirrors a
 * file in markt_mobile/components so a screen looks the same on both:
 *
 *   ScreenHeader      → ScreenHeader.tsx (back · centred title · action)
 *   PageTitle         → the large tab titles (Requests, My Niches)
 *   SearchField       → SearchField.tsx
 *   FilterRail/Chip   → FilterChip.tsx
 *   SettingsSection/Row → SettingsList.tsx
 *   EmptyState        → the 44px-icon empty states on every list
 *   MButton           → button.tsx (primary / secondary / outline)
 *   VerifiedBadge     → VerifiedBadge.tsx
 *   CommunityAvatar   → discoverNiches.tsx CommunityAvatar
 *   Stat              → shop/profile stat columns
 *
 * Icons are lucide (same set as lucide-react-native) at mobile's sizes:
 * 20px / stroke 1.8 in rows, 24px in headers, 44px / stroke 1.5 in empty states.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { BadgeCheck, ChevronRight, Search, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { BackButton } from '@/components/feed/BackButton';
import styles from './m.module.css';

export function ScreenHeader({ title, back, right, subtitle }: { title: string; back?: string; right?: ReactNode; subtitle?: string }) {
  return (
    <header className={styles.screenHeader}>
      <div className={styles.headerSide}>{back ? <BackButton fallback={back} /> : null}</div>
      <div className={styles.headerTitle}>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className={cn(styles.headerSide, styles.headerRight)}>{right}</div>
    </header>
  );
}

/** Large left-aligned title used by tab roots (Requests, Orders, My Niches). */
export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className={styles.pageTitle}>
      <div className={styles.pageTitleText}>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/** Round brand "+" in a page title (Requests, My Niches). */
export function RoundAction({ href, onClick, label, icon: Icon }: { href?: string; onClick?: () => void; label: string; icon: LucideIcon }) {
  return href ? (
    <Link href={href} className={styles.roundAction} aria-label={label} title={label}>
      <Icon size={22} />
    </Link>
  ) : (
    <button type="button" className={styles.roundAction} onClick={onClick} aria-label={label} title={label}>
      <Icon size={22} />
    </button>
  );
}

/** A GET search form styled as mobile's SearchField. */
export function SearchField({
  name = 'q',
  defaultValue,
  placeholder,
  action,
  hidden,
  className,
}: {
  name?: string;
  defaultValue?: string;
  placeholder: string;
  action?: string;
  /** Extra params to keep (e.g. the active filter). */
  hidden?: Record<string, string | undefined>;
  className?: string;
}) {
  return (
    <form role="search" action={action} className={cn(styles.search, className)}>
      <Search size={19} className={styles.searchIcon} aria-hidden />
      <input type="search" name={name} defaultValue={defaultValue} placeholder={placeholder} aria-label={placeholder} />
      {Object.entries(hidden ?? {}).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
    </form>
  );
}

export function FilterRail({ children, label }: { children: ReactNode; label: string }) {
  return (
    <nav className={styles.rail} aria-label={label}>
      {children}
    </nav>
  );
}

export function FilterChip({ href, active, children, tone = 'primary' }: { href: string; active: boolean; children: ReactNode; tone?: 'primary' | 'neutral' }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? 'page' : undefined}
      className={cn(styles.chip, active && (tone === 'primary' ? styles.chipOn : styles.chipOnNeutral))}
    >
      {children}
    </Link>
  );
}

export function RailDivider() {
  return <span className={styles.railDivider} aria-hidden />;
}

export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionHead}>{title}</h2>
      <div className={styles.sectionBody}>{children}</div>
    </section>
  );
}

export function SettingsRow({
  icon: Icon,
  title,
  subtitle,
  value,
  href,
  onClick,
  danger,
  trailing,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  value?: string;
  href?: string;
  onClick?: () => void;
  danger?: boolean;
  trailing?: ReactNode;
}) {
  const inner = (
    <>
      <Icon size={20} strokeWidth={1.8} className={danger ? styles.rowIconDanger : styles.rowIcon} />
      <span className={styles.rowText}>
        <span className={cn(styles.rowTitle, danger && styles.rowTitleDanger)}>{title}</span>
        {subtitle && <span className={styles.rowSub}>{subtitle}</span>}
      </span>
      {value && <span className={styles.rowValue}>{value}</span>}
      {trailing ?? ((href || onClick) && <ChevronRight size={18} className={styles.rowChevron} />)}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={styles.row}>
        {inner}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" className={styles.row} onClick={onClick}>
        {inner}
      </button>
    );
  }
  return <div className={styles.row}>{inner}</div>;
}

export function EmptyState({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className={styles.empty}>
      <Icon size={44} strokeWidth={1.5} className={styles.emptyIcon} aria-hidden />
      <h2>{title}</h2>
      {body && <p>{body}</p>}
      {action && <div className={styles.emptyAction}>{action}</div>}
    </div>
  );
}

type ButtonProps = {
  variant?: 'primary' | 'secondary' | 'outline' | 'ink';
  size?: 'md' | 'sm';
  children: ReactNode;
  className?: string;
} & ({ href: string } | ({ href?: undefined } & React.ButtonHTMLAttributes<HTMLButtonElement>));

/** Mobile button.tsx: primary = brand fill, secondary = sunken, outline = bordered, ink = inverted. */
export function MButton(props: ButtonProps) {
  const { variant = 'primary', size = 'md', children, className } = props;
  const cls = cn(styles.btn, styles[`btn_${variant}`], size === 'sm' && styles.btnSm, className);
  if (props.href !== undefined) {
    return (
      <Link href={props.href} className={cls}>
        {children}
      </Link>
    );
  }
  const { variant: _v, size: _s, className: _c, href: _h, children: _ch, ...rest } = props;
  return (
    <button type="button" {...rest} className={cls}>
      {children}
    </button>
  );
}

export function VerifiedBadge({ kind = 'seller', compact = false, size = 14 }: { kind?: 'seller' | 'purchase'; compact?: boolean; size?: number }) {
  const label = kind === 'seller' ? 'Verified' : 'Verified purchase';
  if (compact) {
    return <BadgeCheck size={size} strokeWidth={2.4} className={kind === 'seller' ? styles.verifiedSeller : styles.verifiedPurchase} aria-label={label} />;
  }
  return (
    <span className={cn(styles.verifiedChip, kind === 'seller' ? styles.verifiedChipSeller : styles.verifiedChipPurchase)}>
      <BadgeCheck size={size} strokeWidth={2.4} /> {label}
    </span>
  );
}

export function CommunityAvatar({ name, imageUrl, size = 48 }: { name: string; imageUrl?: string | null; size?: number }) {
  const radius = Math.round(size * 0.28);
  const usable = imageUrl && /^https?:\/\//i.test(imageUrl) ? imageUrl : null;
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase();
  return (
    <span className={styles.communityAvatar} style={{ width: size, height: size, borderRadius: radius, fontSize: size * 0.36 }} aria-hidden>
      {usable ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={usable} alt="" />
      ) : (
        initials
      )}
    </span>
  );
}

export function StatRow({ stats }: { stats: { value: ReactNode; label: string; href?: string }[] }) {
  return (
    <dl className={styles.stats}>
      {stats.map((s) => (
        <div key={s.label}>
          {s.href ? (
            <Link href={s.href}>
              <dd>{s.value}</dd>
              <dt>{s.label}</dt>
            </Link>
          ) : (
            <>
              <dd>{s.value}</dd>
              <dt>{s.label}</dt>
            </>
          )}
        </div>
      ))}
    </dl>
  );
}

/** Mobile's tab underline row (shop: Products / Posts; niches: Home / Explore). */
export function TabBar({ tabs, label }: { tabs: { href: string; label: string; active: boolean }[]; label: string }) {
  return (
    <nav className={styles.tabs} aria-label={label}>
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} scroll={false} className={cn(styles.tab, t.active && styles.tabOn)} aria-current={t.active ? 'page' : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
