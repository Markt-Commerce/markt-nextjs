'use client';

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Bell, MessageCircle, Sparkles, X } from 'lucide-react';
import { IOS_STORE_URL, ANDROID_STORE_URL, androidIntent, appDeepLink, detectMobileOS, type MobileOS } from '@/lib/app-links';
import styles from './app-prompt.module.css';

const SHEET_KEY = 'markt.appPrompt.sheetSeenAt';
const BANNER_KEY = 'markt.appPrompt.bannerHiddenAt';
const SHEET_EVERY_MS = 3 * 86_400_000; // the full sheet at most every 3 days
const BANNER_QUIET_MS = 7 * 86_400_000; // a dismissed banner stays away a week

// Places where interrupting would cost more than it gains.
const QUIET_PATHS = [/^\/auth\//, /^\/legal\//, /^\/app\/checkout/, /^\/app\/payments/];

function read(key: string): number {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
}
function write(key: string) {
  try {
    localStorage.setItem(key, String(Date.now()));
  } catch {
    // Private mode etc. — the prompt simply comes back next visit.
  }
}

/**
 * "Markt is better in the app", the way X, Instagram and Reddit do it on a
 * phone browser:
 *  1. First visit (then at most every 3 days): a bottom sheet — open the app,
 *     or continue in the browser.
 *  2. After that: a slim smart banner at the top until dismissed (a week).
 * "Open" deep-links to the same screen in the app and falls back to the store.
 * Never on desktop, never inside the installed web app, never on sign-in,
 * legal, checkout or payment pages.
 */
export function AppPrompt() {
  const pathname = usePathname();
  const [os, setOs] = useState<MobileOS>(null);
  const [mode, setMode] = useState<'sheet' | 'banner' | null>(null);

  useEffect(() => {
    const detected = detectMobileOS(navigator.userAgent, navigator.maxTouchPoints, navigator.platform);
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches;
    if (!detected || standalone) return;
    const now = Date.now();
    // Deferred a frame so it's not a synchronous setState in the effect, and
    // so the page paints first — the prompt shouldn't be the first thing drawn.
    const frame = requestAnimationFrame(() => {
      setOs(detected);
      if (now - read(SHEET_KEY) > SHEET_EVERY_MS) setMode('sheet');
      else if (now - read(BANNER_KEY) > BANNER_QUIET_MS) setMode('banner');
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const storeUrl = os === 'android' ? ANDROID_STORE_URL : IOS_STORE_URL;

  const openApp = useCallback(() => {
    const link = appDeepLink(pathname);
    if (os === 'android') {
      window.location.href = androidIntent(link);
      return;
    }
    // iOS: try the scheme; if the page is still in front a moment later, the
    // app isn't installed — go to the App Store (when we know its URL).
    const started = Date.now();
    window.location.href = link;
    if (IOS_STORE_URL) {
      setTimeout(() => {
        if (!document.hidden && Date.now() - started < 2500) window.location.href = IOS_STORE_URL!;
      }, 1600);
    }
  }, [os, pathname]);

  const closeSheet = () => {
    write(SHEET_KEY);
    setMode(read(BANNER_KEY) && Date.now() - read(BANNER_KEY) < BANNER_QUIET_MS ? null : 'banner');
  };
  const closeBanner = () => {
    write(BANNER_KEY);
    setMode(null);
  };

  if (!os || !mode || QUIET_PATHS.some((re) => re.test(pathname))) return null;

  if (mode === 'banner') {
    return (
      <div className={styles.banner} role="region" aria-label="Get the Markt app">
        <button type="button" className={styles.bannerClose} onClick={closeBanner} aria-label="Dismiss">
          <X size={16} />
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/app-icon.png" alt="" className={styles.bannerIcon} />
        <span className={styles.bannerText}>
          <strong>Markt</strong>
          <span>{os === 'ios' ? 'Open in the app' : 'Faster in the app'}</span>
        </span>
        <button type="button" className={styles.bannerOpen} onClick={openApp}>
          Open
        </button>
      </div>
    );
  }

  return (
    <div className={styles.scrim} onClick={(e) => e.target === e.currentTarget && closeSheet()}>
      <div className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="app-prompt-title">
        <span className={styles.grabber} aria-hidden />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/app-icon.png" alt="" className={styles.sheetIcon} />
        <h2 id="app-prompt-title">Markt is better in the app</h2>
        <ul className={styles.perks}>
          <li>
            <MessageCircle size={18} /> Chat with sellers in real time
          </li>
          <li>
            <Bell size={18} /> Order and delivery updates as they happen
          </li>
          <li>
            <Sparkles size={18} /> Your feed, faster
          </li>
        </ul>
        <button type="button" className={styles.primary} onClick={openApp} autoFocus>
          Open the Markt app
        </button>
        {storeUrl && (
          <a href={storeUrl} className={styles.secondary} onClick={() => write(SHEET_KEY)}>
            {os === 'ios' ? 'Get it on the App Store' : 'Get it on Google Play'}
          </a>
        )}
        <button type="button" className={styles.text} onClick={closeSheet}>
          Continue in browser
        </button>
      </div>
    </div>
  );
}
