'use client';

import { useState, useTransition } from 'react';
import { setBlockedAction } from '../../home/actions';
import home from '../../home/home.module.css';

export function UnblockButton({ userId }: { userId: string }) {
  const [blocked, setBlocked] = useState(true);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={home.joinBtn + (blocked ? '' : ` ${home.joinBtnJoined}`)}
      disabled={pending}
      onClick={() => {
        const next = !blocked;
        setBlocked(next);
        start(async () => {
          if (!(await setBlockedAction(userId, next)).ok) setBlocked(!next);
        });
      }}
    >
      {blocked ? 'Unblock' : 'Block'}
    </button>
  );
}
