'use client';

import { Plus } from 'lucide-react';
import { openCompose } from '../../compose/compose-store';
import styles from './niche.module.css';

/** The round brand "+" beside the community avatar — posts into this community. */
export function PostHereButton({ nicheId }: { nicheId: string }) {
  return (
    <button type="button" className={styles.plus} onClick={() => openCompose('post', nicheId)} aria-label="Post in this community" title="Post in this community">
      <Plus size={20} strokeWidth={2.4} />
    </button>
  );
}
