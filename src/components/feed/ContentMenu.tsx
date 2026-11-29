'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useTransition } from 'react';
import { Ban, Check, Flag, Link2, MoreHorizontal, Store, UserCircle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import { REPORT_REASONS, type ReportableType, type ReportReason } from '@/lib/types/people';
import { reportAction, setBlockedAction } from '@/app/app/home/actions';
import styles from './feed.module.css';

export interface ContentMenuTarget {
  type: ReportableType;
  id: string;
  /** In-app path to copy as the share link. */
  path: string;
  authorId?: string;
  authorName?: string;
  isOwn: boolean;
  profileHref?: string;
  shopHref?: string;
}

interface Props {
  target: ContentMenuTarget;
  /** Called once reported, so the list can hide it (mobile does the same). */
  onReported?: () => void;
  onBlocked?: (authorId: string) => void;
}

type Dialog = null | 'reasons' | 'details' | 'reported' | 'block';

/** The "…" on a card: copy link, open profile/shop, report, block — mobile's ContentActionsSheet. */
export function ContentMenu({ target, onReported, onBlocked }: Props) {
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const closeDialog = () => {
    const wasReported = dialog === 'reported';
    setDialog(null);
    setReason(null);
    setDetails('');
    setError('');
    if (wasReported) onReported?.();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${target.path}`);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setOpen(false);
      }, 900);
    } catch {
      setOpen(false);
    }
  };

  const submitReport = () => {
    if (!reason) return;
    setError('');
    start(async () => {
      const res = await reportAction(target.type, target.id, reason, details);
      if (res.ok) setDialog('reported');
      else setError('Could not send the report. Try again.');
    });
  };

  const block = () => {
    if (!target.authorId) return;
    setError('');
    start(async () => {
      const res = await setBlockedAction(target.authorId!, true);
      if (res.ok) {
        setDialog(null);
        onBlocked?.(target.authorId!);
      } else setError('Could not block. Try again.');
    });
  };

  const noun = target.type === 'product' ? 'listing' : target.type === 'chat_message' ? 'message' : target.type;
  const reasons = REPORT_REASONS.filter((r) => !r.appliesTo || r.appliesTo.includes(target.type));

  return (
    <div className={styles.menuWrap} ref={ref}>
      <button
        type="button"
        className={styles.menuBtn}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`More options for this ${noun}`}
      >
        <MoreHorizontal size={18} />
      </button>

      {open && (
        <div className={styles.menu} role="menu">
          <button type="button" role="menuitem" className={styles.menuItem} onClick={copy}>
            {copied ? <Check size={17} /> : <Link2 size={17} />} {copied ? 'Link copied' : 'Copy link'}
          </button>
          {target.profileHref && (
            <Link href={target.profileHref} role="menuitem" className={styles.menuItem}>
              <UserCircle size={17} /> View {target.isOwn ? 'your' : `@${target.authorName}’s`} profile
            </Link>
          )}
          {target.shopHref && (
            <Link href={target.shopHref} role="menuitem" className={styles.menuItem}>
              <Store size={17} /> Visit shop
            </Link>
          )}
          {!target.isOwn && (
            <>
              <button type="button" role="menuitem" className={styles.menuItem} onClick={() => (setOpen(false), setDialog('reasons'))}>
                <Flag size={17} /> Report {noun}
              </button>
              {target.authorId && (
                <button type="button" role="menuitem" className={cn(styles.menuItem, styles.menuDanger)} onClick={() => (setOpen(false), setDialog('block'))}>
                  <Ban size={17} /> Block @{target.authorName}
                </button>
              )}
            </>
          )}
        </div>
      )}

      <Modal open={dialog !== null} onClose={closeDialog} label={dialog === 'block' ? 'Block user' : `Report ${noun}`} size="sm">
        <div className={styles.dialogBody}>
          {dialog === 'reasons' && (
            <>
              <h2>Why are you reporting this {noun}?</h2>
              <p className={styles.dialogLede}>Reports are anonymous. The author won’t know it was you.</p>
              <div role="radiogroup" className={styles.reasonList}>
                {reasons.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    role="radio"
                    aria-checked={reason === r.value}
                    className={cn(styles.reason, reason === r.value && styles.reasonOn)}
                    onClick={() => setReason(r.value)}
                  >
                    <span className={styles.reasonText}>
                      <strong>{r.label}</strong>
                      <span>{r.hint}</span>
                    </span>
                    <span className={styles.radio} aria-hidden />
                  </button>
                ))}
              </div>
              <button type="button" className={styles.dialogPrimary} disabled={!reason} onClick={() => setDialog('details')}>
                Next
              </button>
            </>
          )}

          {dialog === 'details' && (
            <>
              <h2>Anything else we should know?</h2>
              <p className={styles.dialogLede}>{reason === 'other' ? 'Tell us what’s wrong.' : 'Optional — add detail that helps us review it.'}</p>
              <textarea
                className={styles.dialogInput}
                rows={4}
                maxLength={500}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Add details"
                data-autofocus
              />
              {error && <p className={styles.cardError}>{error}</p>}
              <button
                type="button"
                className={styles.dialogPrimary}
                disabled={pending || (reason === 'other' && !details.trim())}
                onClick={submitReport}
              >
                {pending ? 'Sending…' : 'Submit report'}
              </button>
              <button type="button" className={styles.dialogSecondary} onClick={() => setDialog('reasons')}>
                Back
              </button>
            </>
          )}

          {dialog === 'reported' && (
            <>
              <h2>Thanks for letting us know</h2>
              <p className={styles.dialogLede}>We’ll review this {noun}. It’s hidden from your feed in the meantime.</p>
              {target.authorId && (
                <button type="button" className={styles.dialogSecondary} onClick={() => setDialog('block')}>
                  Also block @{target.authorName}
                </button>
              )}
              <button type="button" className={styles.dialogPrimary} onClick={closeDialog}>
                Done
              </button>
            </>
          )}

          {dialog === 'block' && (
            <>
              <h2>Block @{target.authorName}?</h2>
              <p className={styles.dialogLede}>
                They won’t be able to message you or see your posts, and you won’t see theirs. Blocking also removes any follow between you. You
                can unblock them in Settings.
              </p>
              {error && <p className={styles.cardError}>{error}</p>}
              <button type="button" className={cn(styles.dialogPrimary, styles.dialogDanger)} onClick={block} disabled={pending}>
                {pending ? 'Blocking…' : 'Block'}
              </button>
              <button type="button" className={styles.dialogSecondary} onClick={closeDialog}>
                Cancel
              </button>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}
