/**
 * Where the Markt app lives, and how to open a web page in it.
 *
 * Store URLs come from env so they can be set per deployment:
 *   NEXT_PUBLIC_ANDROID_APP_URL  (defaults to the Play listing for the package)
 *   NEXT_PUBLIC_IOS_APP_URL      (https://apps.apple.com/app/id<number>; no default —
 *                                 the numeric id isn't in the codebase)
 *   NEXT_PUBLIC_IOS_APP_ID       (the same number, for Safari's Smart App Banner)
 */
export const APP_SCHEME = 'markt://';
export const ANDROID_PACKAGE = 'com.marktcommerce.markt';

export const ANDROID_STORE_URL =
  process.env.NEXT_PUBLIC_ANDROID_APP_URL || `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`;
export const IOS_STORE_URL = process.env.NEXT_PUBLIC_IOS_APP_URL || null;
export const IOS_APP_ID = process.env.NEXT_PUBLIC_IOS_APP_ID || null;

/** Web route → the app's expo-router path, so "Open in app" lands on the same thing. */
const ROUTES: [RegExp, (id: string) => string][] = [
  [/^\/(?:app\/marketplace\/)?product\/([^/?#]+)/, (id) => `productDetails/${id}`],
  [/^\/app\/community\/post\/([^/?#]+)/, (id) => `postDetails/${id}`],
  [/^\/app\/shops\/([^/?#]+)/, (id) => `shopDetails/${id}`],
  [/^\/app\/communities\/([^/?#]+)/, (id) => `niches/${id}`],
  [/^\/app\/u\/([^/?#]+)/, (id) => `profile/${id}`],
  [/^\/app\/chat\/([^/?#]+)/, (id) => `chat/${id}`],
  [/^\/app\/requests\/([^/?#]+)/, (id) => `requestDetails/${id}`],
  [/^\/app\/orders\/([^/?#]+)/, (id) => `orderdetail/${id}`],
];

export function appDeepLink(pathname: string): string {
  for (const [re, to] of ROUTES) {
    const m = pathname.match(re);
    if (m) return `${APP_SCHEME}${to(m[1])}`;
  }
  return APP_SCHEME;
}

export type MobileOS = 'ios' | 'android' | null;

/** Phones and tablets only — never desktop, even with a narrow window. */
export function detectMobileOS(ua: string, maxTouchPoints = 0, platform = ''): MobileOS {
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipod|ipad/i.test(ua)) return 'ios';
  // iPadOS reports itself as a Mac; touch gives it away.
  if (platform === 'MacIntel' && maxTouchPoints > 1) return 'ios';
  return null;
}

/**
 * Android: an intent URL opens the app if installed and falls through to the
 * Play listing if not — no timer guesswork. iOS has no equivalent, so the
 * caller tries the scheme and falls back to the store after a beat.
 */
export function androidIntent(deepLink: string): string {
  const path = deepLink.replace(APP_SCHEME, '');
  return `intent://${path}#Intent;scheme=markt;package=${ANDROID_PACKAGE};S.browser_fallback_url=${encodeURIComponent(ANDROID_STORE_URL)};end`;
}
