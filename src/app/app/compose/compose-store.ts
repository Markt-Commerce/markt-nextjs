'use client';

/** What the Post modal opens on — mobile's create menu entries. */
export type ComposeKind = 'post' | 'request' | 'product' | 'community';

const EVENT = 'markt:compose';

/** Open the global compose modal from anywhere (rail button, FAB, empty states). */
export function openCompose(kind: ComposeKind = 'post', nicheId?: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { kind, nicheId } }));
}

export function onCompose(fn: (detail: { kind: ComposeKind; nicheId?: string }) => void) {
  const handler = (e: Event) => fn((e as CustomEvent).detail);
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
