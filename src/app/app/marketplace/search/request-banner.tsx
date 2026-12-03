'use client';

import { ChevronRight, Megaphone } from 'lucide-react';
import { openCompose } from '../../compose/compose-store';
import styles from './search.module.css';

/** Mobile search's buyer shortcut: "Can't find it? Create a buyer request…" */
export function RequestBanner() {
  return (
    <button type="button" className={styles.banner} onClick={() => openCompose('request')}>
      <span className={styles.bannerIcon}>
        <Megaphone size={18} />
      </span>
      <span className={styles.bannerText}>Can’t find it? Create a buyer request so sellers can message you about what you’re looking for.</span>
      <ChevronRight size={16} strokeWidth={2} />
    </button>
  );
}
