'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import styles from './modal.module.css';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Accessible name for the dialog. */
  label: string;
  children: ReactNode;
  /** Right side of the header row (e.g. "Drafts"). */
  headerExtra?: ReactNode;
  size?: 'sm' | 'md';
  /** Left header control — defaults to a close ✕. */
  headerStart?: ReactNode;
}

/**
 * X-style dialog: dimmed page, a rounded panel near the top on desktop, and a
 * full-screen sheet on phones. Escape and the backdrop close it; focus moves in
 * on open and back to whatever opened it on close; the page doesn't scroll
 * underneath.
 */
export function Modal({ open, onClose, label, children, headerExtra, size = 'md', headerStart }: Props) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const first = panel.current?.querySelector<HTMLElement>('[data-autofocus], textarea, input, button');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && panel.current) {
        const f = Array.from(
          panel.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), textarea, input:not([type=hidden]):not([hidden]), select, [tabindex]:not([tabindex="-1"])')
        ).filter((el) => el.offsetParent !== null);
        if (f.length === 0) return;
        const [a, z] = [f[0], f[f.length - 1]];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      opener?.focus?.();
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className={styles.backdrop} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panel} className={cn(styles.panel, size === 'sm' && styles.panelSm)} role="dialog" aria-modal="true" aria-label={label}>
        <div className={styles.head}>
          {headerStart ?? (
            <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
              <X size={20} />
            </button>
          )}
          {headerExtra && <div className={styles.headExtra}>{headerExtra}</div>}
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
