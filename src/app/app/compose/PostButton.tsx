'use client';

import { usePathname } from 'next/navigation';
import { Feather, Plus } from 'lucide-react';
import { openCompose } from './compose-store';
import styles from '../layout.module.css';

/** The rail's big "Post" pill (icon-only on the narrow rail). */
export function PostButton() {
  return (
    <button type="button" className={styles.postButton} onClick={() => openCompose('post')} aria-label="Create a post">
      <Feather size={22} className={styles.postButtonIcon} />
      <span className={styles.postButtonLabel}>Post</span>
    </button>
  );
}

/** Phone-width floating action button — the mobile app's bottom-right "+". */
export function ComposeFab() {
  const pathname = usePathname();
  // A conversation has its own composer; the FAB covered its Send button.
  if (/^\/app\/chat\/[^/]+/.test(pathname) || pathname.startsWith('/app/checkout')) return null;
  return (
    <button type="button" className={styles.fab} onClick={() => openCompose('post')} aria-label="Create post or product">
      <Plus size={26} />
    </button>
  );
}
