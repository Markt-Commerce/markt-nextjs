import Link from 'next/link';
import { Receipt, ShoppingCart } from 'lucide-react';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { getCartGroups } from '@/lib/api/cart';
import { listOrders, listSellerOrderItems } from '@/lib/api/orders';
import { safeFetch } from '@/lib/api/safe';
import { formatNaira } from '@/lib/types/business';
import { isActiveOrder, orderTotal } from '@/lib/types/order';
import { cn } from '@/lib/cn';
import { CartGroupCard } from '@/components/orders/CartGroupCard';
import { OrderRow } from '@/components/orders/OrderRow';
import { EmptyState, MButton } from '@/components/m';
import { Screen } from '@/components/m/Screen';
import { CouponForm } from '../cart/coupon-form';
import styles from './orders.module.css';

type Tab = 'cart' | 'ongoing' | 'completed';

/** Mobile app/(tabs)/orders.tsx — cart and orders in one place (Chowdeck-style). */
export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireSession();
  const isBuyer = user.current_role === 'buyer';
  const requested = (await searchParams).tab;
  const tab: Tab = !isBuyer ? 'ongoing' : requested === 'ongoing' || requested === 'completed' ? requested : 'cart';
  const cookie = await getForwardedCookie();

  const [cart, orders, sellerItems] = await Promise.all([
    isBuyer && tab === 'cart' ? safeFetch(() => getCartGroups(cookie), { groups: [], total_items: 0 }) : Promise.resolve(null),
    isBuyer && tab !== 'cart' ? safeFetch(() => listOrders(cookie), []) : Promise.resolve([]),
    !isBuyer ? safeFetch(() => listSellerOrderItems(cookie), []) : Promise.resolve([]),
  ]);
  const needsAction = isBuyer && tab !== 'cart' ? orders.filter((o) => o.status === 'pending_payment').length : 0;
  const tabs = isBuyer
    ? [
        { id: 'cart' as const, label: 'My Cart', badge: 0 },
        { id: 'ongoing' as const, label: 'Ongoing', badge: needsAction },
        { id: 'completed' as const, label: 'Completed', badge: 0 },
      ]
    : [{ id: 'ongoing' as const, label: 'Orders', badge: 0 }];
  const shown = orders.filter((o) => (tab === 'ongoing' ? isActiveOrder(o.status) : !isActiveOrder(o.status)));
  const a = user.address;
  const address = a ? [a.house_number && a.street ? `${a.house_number} ${a.street}` : a.street, a.city].filter(Boolean).join(', ') : null;
  const subtotal = cart?.groups.reduce((s, g) => s + g.subtotal, 0) ?? 0;

  return (
    <Screen label="Orders">
      <div className={styles.head}>
        <h1>Orders</h1>
        <nav className={styles.segment} aria-label="Orders">
          {tabs.map((t) => (
            <Link
              key={t.id}
              href={t.id === 'cart' ? '/app/orders' : `/app/orders?tab=${t.id}`}
              className={cn(styles.segmentItem, tab === t.id && styles.segmentOn)}
              aria-current={tab === t.id ? 'page' : undefined}
              scroll={false}
            >
              {t.label}
              {t.badge > 0 && (
                <span className={styles.badge} aria-label={`${t.badge} awaiting your decision`}>
                  {t.badge > 9 ? '9+' : t.badge}
                </span>
              )}
            </Link>
          ))}
        </nav>
      </div>

      {tab === 'cart' && cart && (
        cart.groups.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="Your cart is empty"
            body="Add something from a shop or the feed and it shows up here, grouped by seller."
            action={<MButton href="/app/marketplace">Start shopping</MButton>}
          />
        ) : (
          <div className={styles.cart}>
            {cart.groups.map((g) => (
              <CartGroupCard key={g.seller_id ?? g.shop_name ?? 'shop'} group={g} address={address} />
            ))}
            <div className={styles.summary}>
              <CouponForm />
              <div className={styles.summaryRow}>
                <span>Subtotal</span>
                <span>{formatNaira(subtotal)}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Delivery</span>
                <span>Calculated at checkout</span>
              </div>
              <MButton href="/app/checkout" className={styles.checkout}>
                Checkout · {formatNaira(subtotal)}
              </MButton>
            </div>
          </div>
        )
      )}

      {isBuyer && tab !== 'cart' && (
        shown.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title={tab === 'ongoing' ? 'No ongoing orders' : 'No completed orders yet'}
            body={tab === 'ongoing' ? 'Orders you place show up here until they’re delivered.' : 'Delivered, cancelled and returned orders land here.'}
            action={<MButton href="/app/marketplace">Start shopping</MButton>}
          />
        ) : (
          <div className={styles.list}>
            {shown.map((o) => {
              const first = o.items[0];
              const more = o.items.length - 1;
              return (
                <OrderRow
                  key={o.id}
                  href={`/app/orders/${o.id}`}
                  title={first?.product?.name ?? `Order ${o.order_number}`}
                  subtitle={`#${o.order_number}${more > 0 ? ` · +${more} more` : ''}`}
                  price={orderTotal(o)}
                  status={o.status}
                  image={first?.product?.image_url}
                />
              );
            })}
          </div>
        )
      )}

      {!isBuyer && (
        sellerItems.length === 0 ? (
          <EmptyState icon={Receipt} title="No orders yet" body="When buyers order from your shop, each item shows up here to fulfil." />
        ) : (
          <div className={styles.list}>
            {sellerItems.map((it) => (
              <OrderRow
                key={it.id}
                href={`/app/orders/${it.order_id}`}
                title={`From: ${it.order?.buyer?.buyername ?? it.order?.buyer?.username ?? 'Buyer'}`}
                subtitle={`Product: ${it.product?.name ?? 'Item'} · Qty ${it.quantity}`}
                price={it.price * it.quantity}
                status={it.status}
                image={it.product?.image_url}
              />
            ))}
          </div>
        )
      )}
    </Screen>
  );
}
