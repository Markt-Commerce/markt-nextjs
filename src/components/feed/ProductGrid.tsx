'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { Check, MessageCircle, ShoppingCart } from 'lucide-react';
import { formatNaira } from '@/lib/types/business';
import { discountPercent } from '@/lib/types/feed';
import { chatAboutProductAction, quickAddToCartAction } from '@/app/app/home/actions';
import styles from './feed.module.css';

export interface GridProduct {
  id: string;
  name: string;
  price: number;
  compare_at_price?: number | null;
  image?: string | null;
  /** Seller's user id, for "Chat". */
  sellerUserId?: string;
}

/**
 * Port of mobile's productDisplayComponent: two-up cards, square photo with
 * the price as a brand pill top-right (and the saving under it), one-line
 * name, then "Add" + "Chat" pills — buyers only, never on your own products.
 */
export function ProductGrid({ products, showActions = false }: { products: GridProduct[]; showActions?: boolean }) {
  return (
    <ul className={styles.productGrid}>
      {products.map((p) => (
        <ProductTile key={p.id} product={p} showActions={showActions} />
      ))}
    </ul>
  );
}

function ProductTile({ product: p, showActions }: { product: GridProduct; showActions: boolean }) {
  const off = discountPercent(p.price, p.compare_at_price);
  const [state, setState] = useState<'idle' | 'adding' | 'added'>('idle');
  const [chatting, startChat] = useTransition();
  const [, start] = useTransition();

  return (
    <li className={styles.tile}>
      <Link href={`/app/marketplace/product/${p.id}`} className={styles.tileImage} aria-label={p.name}>
        {p.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.image} alt="" loading="lazy" />
        ) : null}
        <span className={styles.tilePills}>
          <span className={styles.tilePrice}>{formatNaira(p.price)}</span>
          {off !== null && <span className={styles.tileOff}>{off}% off</span>}
        </span>
      </Link>
      <div className={styles.tileBody}>
        <Link href={`/app/marketplace/product/${p.id}`} className={styles.tileName}>
          {p.name}
        </Link>
        {showActions && (
          <div className={styles.tileActions}>
            <button
              type="button"
              className={styles.tilePill}
              disabled={state === 'adding'}
              aria-label={`Add ${p.name} to cart`}
              onClick={() => {
                setState('adding');
                start(async () => setState((await quickAddToCartAction(p.id)).ok ? 'added' : 'idle'));
              }}
            >
              {state === 'added' ? <Check size={16} /> : <ShoppingCart size={16} />}
              {state === 'adding' ? 'Adding…' : state === 'added' ? 'Added' : 'Add'}
            </button>
            {p.sellerUserId && (
              <button
                type="button"
                className={styles.tilePill}
                disabled={chatting}
                aria-label={`Message seller about ${p.name}`}
                onClick={() => startChat(async () => void (await chatAboutProductAction(p.sellerUserId!, p.id)))}
              >
                <MessageCircle size={16} /> Chat
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
