'use client';

import { useState, useTransition } from 'react';
import { ChevronDown, ChevronUp, Minus, Plus, Store, Trash2, Truck } from 'lucide-react';
import { formatNaira } from '@/lib/types/business';
import type { CartGroup, CartItem } from '@/lib/types/cart';
import { primaryImageUrl } from '@/lib/types/product';
import { removeCartItemAction, updateCartItemAction } from '@/app/app/cart/actions';
import styles from './orders.module.css';

/** Port of mobile components/cart/CartGroupCard: one shop's part of the cart. */
export function CartGroupCard({ group, address }: { group: CartGroup; address?: string | null }) {
  const [open, setOpen] = useState(true);
  const banner = group.banner_url && /^https?:/.test(group.banner_url) ? group.banner_url : null;
  return (
    <section className={styles.group} aria-label={group.shop_name ?? 'Shop'}>
      <div className={styles.groupHead}>
        {banner ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={banner} alt="" className={styles.groupMark} />
        ) : (
          <span className={styles.groupMark}>
            <Store size={18} />
          </span>
        )}
        <span className={styles.groupText}>
          <strong>{group.shop_name || 'This shop'}</strong>
          <span>
            {group.item_count} item{group.item_count === 1 ? '' : 's'} · {formatNaira(group.subtotal)}
          </span>
        </span>
        <button type="button" className={styles.groupToggle} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? 'Hide' : 'View selection'} {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {open && (
        <div className={styles.groupItems}>
          {group.items.map((item) => (
            <CartLine key={item.id} item={item} />
          ))}
        </div>
      )}

      <div className={styles.groupFoot}>
        <p className={styles.deliver}>
          <Truck size={16} />
          {address ? (
            <span>
              Delivering to <strong>{address}</strong>
            </span>
          ) : (
            <span className={styles.chooseAddress}>Choose a delivery address at checkout</span>
          )}
        </p>
      </div>
    </section>
  );
}

/** Mobile's cart line: 64px image, name, price, − qty + stepper, trash, line total. */
function CartLine({ item }: { item: CartItem }) {
  const [qty, setQty] = useState(item.quantity);
  const [gone, setGone] = useState(false);
  const [pending, start] = useTransition();
  if (gone) return null;
  const image = item.product ? primaryImageUrl(item.product) : undefined;

  const set = (next: number) => {
    const prev = qty;
    setQty(next);
    start(async () => {
      const res = await updateCartItemAction(item.id, next);
      if (res.error) setQty(prev);
    });
  };

  return (
    <div className={styles.line}>
      <div className={styles.lineTop}>
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className={styles.lineImg} />
        ) : (
          <span className={styles.lineImg} />
        )}
        <div className={styles.lineMain}>
          <p className={styles.lineName}>{item.product?.name ?? 'Product'}</p>
          <div className={styles.lineRow}>
            <strong>{formatNaira(item.product_price)}</strong>
            <span className={styles.stepper}>
              <button type="button" className={styles.stepMinus} disabled={pending || qty <= 1} onClick={() => set(qty - 1)} aria-label="Decrease quantity">
                <Minus size={15} />
              </button>
              <span className={styles.qty} aria-live="polite">
                {qty}
              </span>
              <button type="button" className={styles.stepPlus} disabled={pending} onClick={() => set(qty + 1)} aria-label="Increase quantity">
                <Plus size={15} />
              </button>
              <button
                type="button"
                className={styles.stepMinus}
                disabled={pending}
                aria-label={`Remove ${item.product?.name ?? 'item'}`}
                onClick={() =>
                  start(async () => {
                    const res = await removeCartItemAction(item.id);
                    if (!res.error) setGone(true);
                  })
                }
              >
                <Trash2 size={16} />
              </button>
            </span>
          </div>
        </div>
      </div>
      <div className={styles.lineTotal}>
        <span>Line total</span>
        <strong>{formatNaira(item.product_price * qty)}</strong>
      </div>
    </div>
  );
}
