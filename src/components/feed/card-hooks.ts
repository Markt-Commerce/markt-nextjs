'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

/**
 * X-style "the whole card opens the thing": a click anywhere on the card
 * navigates, unless it landed on its own control (link, button, video) or the
 * user was selecting text.
 */
export function useCardNavigation(href: string) {
  const router = useRouter();
  return useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      const target = e.target as HTMLElement;
      // Clicks inside a portal (the report dialog) bubble here through the
      // React tree without being inside the card's DOM.
      if (!e.currentTarget.contains(target)) return;
      if (target.closest('a, button, video, input, textarea, select, label')) return;
      if (window.getSelection()?.toString()) return;
      if (e.metaKey || e.ctrlKey) window.open(href, '_blank');
      else router.push(href);
    },
    [href, router]
  );
}

/** Copies an absolute link to an in-app path; `copied` flips true briefly. */
export function useCopyLink(path: string) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard can be blocked (insecure origin, denied permission); the
      // button simply doesn't confirm.
    }
  }, [path]);
  return { copied, copy };
}
