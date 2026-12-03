'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowRightLeft, LogOut, Moon, MoreHorizontal, Settings, Sun, UserCircle } from 'lucide-react';
import { usePathname } from 'next/navigation';
import type { AppMode } from '@/lib/business-mode';
import { switchModeAction } from './business/actions';
import { effectiveMode } from './mode-switch';
import { logoutAction } from '@/app/auth/actions';
import { cn } from '@/lib/cn';
import { getThemeServerSnapshot, getThemeSnapshot, subscribeTheme, toggleTheme } from '@/lib/theme-storage';
import { Avatar } from '@/components/feed/Avatar';
import styles from './layout.module.css';

interface Props {
  displayName: string;
  username: string;
  role: string;
  avatarUrl?: string;
  /** `rail`: X-style account card at the foot of the rail. `compact`: avatar only (mobile top bar). */
  variant?: 'rail' | 'compact';
  /** Business mode is on: offer the Markt/Business switch here (it doesn't fit the phone bar). */
  businessMode?: AppMode;
}

export function UserMenu({ displayName, username, role, avatarUrl, variant = 'rail', businessMode }: Props) {
  const pathname = usePathname();
  const currentMode = businessMode ? effectiveMode(businessMode, pathname) : null;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getThemeServerSnapshot);
  const isDark = theme === 'dark';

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
    <div className={cn(styles.accountWrap, variant === 'compact' && styles.accountWrapCompact)} ref={ref}>
      <button
        type="button"
        className={variant === 'rail' ? styles.accountCard : styles.accountCompact}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
      >
        <Avatar src={avatarUrl} name={displayName} size={variant === 'rail' ? 40 : 32} />
        {variant === 'rail' && (
          <>
            <span className={styles.accountMeta}>
              <span className={styles.accountName}>{displayName}</span>
              <span className={styles.accountHandle}>
                @{username} · <span className={styles.accountRole}>{role}</span>
              </span>
            </span>
            <MoreHorizontal size={18} className={styles.accountMore} />
          </>
        )}
      </button>

      {open && (
        <div className={cn(styles.popover, variant === 'rail' ? styles.popoverUp : styles.popoverDown)} role="menu">
          <Link href="/app/profile" role="menuitem" className={styles.popoverItem} onClick={() => setOpen(false)}>
            <UserCircle size={18} /> Profile
          </Link>
          <Link href="/app/settings" role="menuitem" className={styles.popoverItem} onClick={() => setOpen(false)}>
            <Settings size={18} /> Settings
          </Link>
          {currentMode && (
            <form action={switchModeAction.bind(null, currentMode === 'business' ? 'consumer' : 'business')} className={styles.popoverModeForm}>
              <button type="submit" role="menuitem" className={styles.popoverItem}>
                <ArrowRightLeft size={18} /> Switch to {currentMode === 'business' ? 'Markt' : 'Business'}
              </button>
            </form>
          )}
          <button type="button" role="menuitem" className={styles.popoverItem} onClick={toggleTheme}>
            {isDark ? <Sun size={18} /> : <Moon size={18} />} {isDark ? 'Light mode' : 'Dark mode'}
          </button>
          <hr className={styles.popoverRule} />
          <form action={logoutAction}>
            <button type="submit" role="menuitem" className={styles.popoverItem}>
              <LogOut size={18} /> Log out @{username}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
