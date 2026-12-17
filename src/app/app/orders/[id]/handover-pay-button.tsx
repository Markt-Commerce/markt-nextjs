'use client';

import { useState, useTransition } from 'react';
import { CreditCard } from 'lucide-react';
import { payAtHandoverAction } from '../actions';
import styles from './page.module.css';

/** Payment-at-handover "Pay now" for the order detail page. Shown once the
 * order is out for delivery and not yet paid; the backend refuses until the
 * rider is actually at the door, so an early tap surfaces that message. */
export function HandoverPayButton({ orderId }: { orderId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState('');

  const onClick = () => {
    startTransition(async () => {
      const result = await payAtHandoverAction(orderId);
      if (result.url) {
        window.location.href = result.url;
      } else {
        setError(result.error ?? 'Could not start payment.');
      }
    });
  };

  return (
    <>
      <div className={styles.actionRow}>
        <button type="button" className={styles.primaryBtn} disabled={pending} onClick={onClick} style={{ border: 0, cursor: 'pointer' }}>
          <CreditCard size={14} style={{ display: 'inline', marginRight: 4 }} />
          {pending ? 'Starting payment…' : 'Pay for this order'}
        </button>
      </div>
      {error && <p className={styles.noteText}>{error}</p>}
    </>
  );
}
