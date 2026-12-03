'use client';

import { Plus } from 'lucide-react';
import { openCompose } from '../compose/compose-store';
import styles from './communities.module.css';

/** The header "+" on mobile's Communities screen (sellers create communities). */
export function CreateCommunityButton() {
  return (
    <button type="button" className={styles.headerPlus} onClick={() => openCompose('community')} aria-label="Create community" title="Create community">
      <Plus size={22} />
    </button>
  );
}
