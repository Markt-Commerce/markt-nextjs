'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ShoppingCart } from 'lucide-react';
import { cn } from '@/lib/cn';
import styles from './layout.module.css';

/**
 * Mobile's CartFab: a way back to the cart, and the acknowledgement that an
 * add worked. Buyers only, only once the cart has something in it, and not on
 * the cart/checkout screens themselves. The count comes from the /app layout,
 * which every add-to-cart action revalidates — so it updates as you add.
 */
export function CartFab({ count, isBuyer }: { count: number; isBuyer: boolean }) {
  const pathname = usePathname();
  const prev = useRef(count);
  const [bump, setBump] = useState(false);

  useEffect(() => {
    if (count > prev.current) {
      setBump(true);
      const t = setTimeout(() => setBump(false), 450);
      prev.current = count;
      return () => clearTimeout(t);
    }
    prev.current = count;
  }, [count]);

  if (!isBuyer || count <= 0) return null;
  if (pathname.startsWith('/app/orders') || pathname.startsWith('/app/checkout') || pathname.startsWith('/app/chat/')) return null;

  return (
    <Link href="/app/orders" className={cn(styles.cartFab, bump && styles.cartFabBump)} aria-label={`Open cart, ${count} item${count === 1 ? '' : 's'}`}>
      <ShoppingCart size={22} />
      <span className={styles.cartFabBadge}>{count > 99 ? '99+' : count}</span>
    </Link>
  );
}
