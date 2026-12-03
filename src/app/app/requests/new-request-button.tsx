'use client';

import { Plus } from 'lucide-react';
import { MButton, RoundAction } from '@/components/m';
import { openCompose } from '../compose/compose-store';

/** The round brand "+" (or a labelled button) that opens the Request form in the Post modal. */
export function NewRequestButton({ label }: { label?: string }) {
  if (label) {
    return (
      <MButton onClick={() => openCompose('request')}>
        {label}
      </MButton>
    );
  }
  return <RoundAction onClick={() => openCompose('request')} label="Create a request" icon={Plus} />;
}
