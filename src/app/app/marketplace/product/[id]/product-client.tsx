'use client';

import { useState, useTransition, type ReactNode } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronUp, Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/cn';
import { chatAboutProductAction, quickAddToCartAction } from '@/app/app/home/actions';
import { addToCartAction } from '@/app/app/cart/actions';
import styles from './product.module.css';

/** h-80 hero with dot/thumb pager (mobile's FlatList pager + dots). */
export function Gallery({ images, name }: { images: string[]; name: string }) {
  const [i, setI] = useState(0);
  if (images.length === 0) {
    return (
      <div className={cn(styles.hero, styles.heroEmpty)}>
        <span>No image</span>
      </div>
    );
  }
  return (
    <>
      <div className={styles.hero}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[i]} alt={name} />
      </div>
      {images.length > 1 && (
        <div className={styles.thumbs} role="tablist" aria-label="Photos">
          {images.map((src, idx) => (
            <button key={src + idx} type="button" role="tab" aria-selected={idx === i} className={cn(styles.thumb, idx === i && styles.thumbOn)} onClick={() => setI(idx)} aria-label={`Photo ${idx + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/**
 * Mobile's action row (Add to cart · Message Seller, or "Your listing"), the
 * product info passed through as children, then the Quantity stepper.
 */
export function ProductActions({
  productId,
  sellerUserId,
  isBuyer,
  isOwn,
  stock,
  children,
}: {
  productId: string;
  sellerUserId?: string;
  isBuyer: boolean;
  isOwn: boolean;
  stock: number;
  children: ReactNode;
}) {
  const [qty, setQty] = useState(1);
  const [state, setState] = useState<'idle' | 'adding' | 'added'>('idle');
  const [error, setError] = useState('');
  const [chatting, startChat] = useTransition();
  const [, start] = useTransition();
  const out = stock < 1;

  const add = () => {
    setState('adding');
    setError('');
    start(async () => {
      const res =
        qty === 1
          ? await quickAddToCartAction(productId)
          : await (async () => {
              const fd = new FormData();
              fd.set('product_id', productId);
              fd.set('quantity', String(qty));
              const r = await addToCartAction({}, fd);
              return r.error ? { ok: false, error: r.error } : { ok: true };
            })();
      if (res.ok) setState('added');
      else {
        setState('idle');
        setError(res.error ?? 'Could not add to cart.');
      }
    });
  };

  return (
    <>
      <div className={styles.actions}>
        {isOwn ? (
          <span className={styles.ownListing}>Your listing</span>
        ) : (
          <>
            {isBuyer && (
              <button type="button" className={styles.addBtn} onClick={add} disabled={out || state === 'adding'}>
                {out ? 'Out of stock' : state === 'adding' ? 'Adding…' : state === 'added' ? 'Added to cart' : 'Add to cart'}
              </button>
            )}
            {sellerUserId && (
              <button
                type="button"
                className={styles.messageBtn}
                disabled={chatting}
                onClick={() =>
                  startChat(async () => {
                    const r = await chatAboutProductAction(sellerUserId, productId);
                    if (r?.error) setError(r.error);
                  })
                }
              >
                {chatting ? 'Opening…' : 'Message Seller'}
              </button>
            )}
          </>
        )}
      </div>
      {state === 'added' && (
        <p className={styles.note}>
          Added. <Link href="/app/orders">View cart</Link>
        </p>
      )}
      {error && <p className={styles.noteError}>{error}</p>}

      {children}

      {isBuyer && !isOwn && !out && (
        <div className={styles.qtyBlock}>
          <p>Quantity</p>
          <div className={styles.qtyRow}>
            <button type="button" className={styles.qtyBtn} onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">
              <Minus size={18} />
            </button>
            <span className={styles.qtyValue} aria-live="polite">
              {qty}
            </span>
            <button type="button" className={styles.qtyBtn} onClick={() => setQty((q) => Math.min(stock, q + 1))} disabled={qty >= stock} aria-label="Increase quantity">
              <Plus size={18} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/** The collapsible Description row (border-t, chevron). */
export function Description({ text }: { text: string }) {
  const [open, setOpen] = useState(true);
  return (
    <div className={styles.desc}>
      <button type="button" className={styles.descHead} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span>Description</span>
        {open ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
      </button>
      {open && <p className={styles.descBody}>{text}</p>}
    </div>
  );
}
