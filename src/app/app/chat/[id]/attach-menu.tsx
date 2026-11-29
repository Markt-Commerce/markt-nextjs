'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { ClipboardList, ImagePlus, Package, Percent, Plus, Tag } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatNaira } from '@/lib/types/business';
import { Modal } from '@/components/ui/Modal';
import { attachContextAction, createDiscountAction, sendImageAction, shareProductAction, shareRequestAction } from './actions';
import styles from './chat.module.css';

type Ctx = Awaited<ReturnType<typeof attachContextAction>>;
type Sheet = null | 'products' | 'requests' | 'discount' | 'offers';

export interface DiscountTarget {
  productId?: string;
  productName?: string | null;
}

/**
 * Mobile's chatAttachmentSheet behind the composer's "+":
 * Photos for everyone; Product, Discount and Offers for sellers; Request for buyers.
 */
export function AttachMenu({
  roomId,
  role,
  onSent,
  discountFor,
  onDiscountClosed,
  offersCount,
}: {
  roomId: number;
  role: 'buyer' | 'seller' | string;
  onSent: () => void;
  /** Set from a product message's "%": opens the discount form scoped to it. */
  discountFor: DiscountTarget | null;
  onDiscountClosed: () => void;
  offersCount: number;
}) {
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [ctx, setCtx] = useState<Ctx | null>(null);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const isSeller = role === 'seller';

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  // A "%" on a product message opens the discount form for that product.
  const current: Sheet = sheet ?? (discountFor ? 'discount' : null);

  const loadCtx = () => {
    if (!ctx) attachContextAction().then(setCtx).catch(() => setCtx({ products: [], requests: [] }));
  };
  const choose = (s: Sheet) => {
    setOpen(false);
    setError('');
    if (s === 'products' || s === 'requests') loadCtx();
    setSheet(s);
  };
  const close = () => {
    setSheet(null);
    setError('');
    onDiscountClosed();
  };
  const run = (fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      const res = await fn();
      if (res.error) setError(res.error);
      else {
        close();
        onSent();
      }
    });

  return (
    <div className={styles.attachWrap} ref={wrap}>
      <button type="button" className={styles.attachBtn} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" aria-label="Attach" disabled={pending}>
        <Plus size={22} />
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*,video/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          const fd = new FormData();
          fd.set('file', file);
          setError('');
          start(async () => {
            const res = await sendImageAction(roomId, fd);
            if (res.error) setError(res.error);
            else onSent();
          });
        }}
      />

      {open && (
        <div className={styles.attachMenu} role="menu">
          <button type="button" role="menuitem" className={styles.attachItem} onClick={() => (setOpen(false), fileRef.current?.click())}>
            <span className={styles.attachIcon}>
              <ImagePlus size={18} />
            </span>
            <span>
              <strong>Photos & videos</strong>
              <small>Send a picture or a clip</small>
            </span>
          </button>
          {isSeller && (
            <button type="button" role="menuitem" className={styles.attachItem} onClick={() => choose('products')}>
              <span className={styles.attachIcon}>
                <Package size={18} />
              </span>
              <span>
                <strong>Product</strong>
                <small>Share one of your listings</small>
              </span>
            </button>
          )}
          {!isSeller && (
            <button type="button" role="menuitem" className={styles.attachItem} onClick={() => choose('requests')}>
              <span className={styles.attachIcon}>
                <ClipboardList size={18} />
              </span>
              <span>
                <strong>Request</strong>
                <small>Share what you’re looking for</small>
              </span>
            </button>
          )}
          {isSeller && (
            <button type="button" role="menuitem" className={styles.attachItem} onClick={() => choose('discount')}>
              <span className={styles.attachIcon}>
                <Percent size={18} />
              </span>
              <span>
                <strong>Discount</strong>
                <small>Offer this buyer a deal</small>
              </span>
            </button>
          )}
          {isSeller && offersCount > 0 && (
            <button type="button" role="menuitem" className={styles.attachItem} onClick={() => choose('offers')}>
              <span className={styles.attachIcon}>
                <Tag size={18} />
              </span>
              <span>
                <strong>Offers</strong>
                <small>{offersCount} sent in this chat</small>
              </span>
            </button>
          )}
        </div>
      )}
      {pending && !current && <span className={styles.attachBusy}>Sending…</span>}
      {error && !current && <span className={styles.attachError}>{error}</span>}

      <Modal open={current === 'products'} onClose={close} label="Share a product" size="sm">
        <div className={styles.sheet}>
          <h2>Share a product</h2>
          {!ctx ? (
            <p className={styles.sheetNote}>Loading your products…</p>
          ) : ctx.products.length === 0 ? (
            <p className={styles.sheetNote}>You haven’t listed any products yet.</p>
          ) : (
            <ul className={styles.pickList}>
              {ctx.products.map((p) => (
                <li key={p.id}>
                  <button type="button" className={styles.pickItem} disabled={pending} onClick={() => run(() => shareProductAction(roomId, p.id))}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.image ? <img src={p.image} alt="" /> : <span className={styles.pickPlaceholder} />}
                    <span>
                      <strong>{p.name}</strong>
                      <small>{formatNaira(p.price)}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {error && <p className={styles.sheetError}>{error}</p>}
        </div>
      </Modal>

      <Modal open={current === 'requests'} onClose={close} label="Share a request" size="sm">
        <div className={styles.sheet}>
          <h2>Share a request</h2>
          {!ctx ? (
            <p className={styles.sheetNote}>Loading your requests…</p>
          ) : ctx.requests.length === 0 ? (
            <p className={styles.sheetNote}>You have no open requests. Create one from the Requests tab.</p>
          ) : (
            <ul className={styles.pickList}>
              {ctx.requests.map((r) => (
                <li key={r.id}>
                  <button type="button" className={styles.pickItem} disabled={pending} onClick={() => run(() => shareRequestAction(roomId, r))}>
                    <span className={styles.pickPlaceholder}>
                      <ClipboardList size={18} />
                    </span>
                    <span>
                      <strong>{r.title}</strong>
                      <small>{r.budget ? `Budget ${formatNaira(r.budget)}` : 'No budget set'}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {error && <p className={styles.sheetError}>{error}</p>}
        </div>
      </Modal>

      <Modal open={current === 'discount'} onClose={close} label="Offer a discount" size="sm">
        <DiscountForm
          target={discountFor}
          pending={pending}
          error={error}
          onSubmit={(input) => run(() => createDiscountAction(roomId, { ...input, productId: discountFor?.productId }))}
        />
      </Modal>

      <Modal open={current === 'offers'} onClose={close} label="Offers" size="sm">
        <div className={styles.sheet}>
          <h2>Offers in this chat</h2>
          <p className={styles.sheetNote}>
            {offersCount} discount{offersCount === 1 ? '' : 's'} sent. Each shows in the conversation with its live status — accepted, declined, used or
            expired.
          </p>
        </div>
      </Modal>
    </div>
  );
}

/** Mobile DiscountOfferSheet: % or ₦ off, how long it lasts, an optional minimum and note. */
function DiscountForm({
  target,
  pending,
  error,
  onSubmit,
}: {
  target: DiscountTarget | null;
  pending: boolean;
  error: string;
  onSubmit: (input: { type: 'percentage' | 'fixed_amount'; value: number; days: number; minimum?: number; note?: string }) => void;
}) {
  const [type, setType] = useState<'percentage' | 'fixed_amount'>('percentage');
  return (
    <form
      className={styles.sheet}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        onSubmit({
          type,
          value: Number(fd.get('value')),
          days: Number(fd.get('days')) || 3,
          minimum: Number(fd.get('minimum')) || undefined,
          note: String(fd.get('note') ?? ''),
        });
      }}
    >
      <h2>Offer a discount</h2>
      <p className={styles.sheetNote}>{target?.productId ? `On ${target.productName || 'this product'} only.` : 'On anything in your shop.'}</p>
      <div className={styles.segment} role="radiogroup" aria-label="Discount type">
        <button type="button" role="radio" aria-checked={type === 'percentage'} className={cn(styles.segmentBtn, type === 'percentage' && styles.segmentOn)} onClick={() => setType('percentage')}>
          % off
        </button>
        <button type="button" role="radio" aria-checked={type === 'fixed_amount'} className={cn(styles.segmentBtn, type === 'fixed_amount' && styles.segmentOn)} onClick={() => setType('fixed_amount')}>
          ₦ off
        </button>
      </div>
      <label className={styles.field}>
        <span>{type === 'percentage' ? 'Percent off' : 'Amount off (₦)'}</span>
        <input name="value" type="number" min="1" max={type === 'percentage' ? 90 : undefined} step="any" required placeholder={type === 'percentage' ? '10' : '2000'} data-autofocus />
      </label>
      <div className={styles.fieldRow}>
        <label className={styles.field}>
          <span>Lasts (days)</span>
          <input name="days" type="number" min="1" max="30" defaultValue={3} required />
        </label>
        <label className={styles.field}>
          <span>Minimum order (₦) · optional</span>
          <input name="minimum" type="number" min="0" step="any" placeholder="0" />
        </label>
      </div>
      <label className={styles.field}>
        <span>Note · optional</span>
        <input name="note" maxLength={200} placeholder="For you, 10% off the star-print shirt" />
      </label>
      {error && <p className={styles.sheetError}>{error}</p>}
      <button type="submit" className={styles.sheetPrimary} disabled={pending}>
        {pending ? 'Sending…' : 'Send offer'}
      </button>
    </form>
  );
}
