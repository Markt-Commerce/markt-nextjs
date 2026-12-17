import Link from 'next/link';
import { CheckCircle2, Clock } from 'lucide-react';
import { getForwardedCookie } from '@/lib/api/session';
import { getOrder } from '@/lib/api/orders';
import { getPaymentConfig } from '@/lib/api/payments';
import { safeFetch } from '@/lib/api/safe';
import { PayNowButton } from './pay-now-button';
import styles from './page.module.css';
import { formatNaira } from '@/lib/types/business';

export default async function OrderConfirmationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cookie = await getForwardedCookie();

  let order;
  try {
    order = await getOrder(id, cookie);
  } catch {
    return (
      <div className={styles.page}>
        <p>We couldn&apos;t load your order confirmation right now.</p>
        <div className={styles.actions}>
          <Link href={`/app/orders/${id}`} className={styles.primaryBtn}>
            View Order
          </Link>
        </div>
      </div>
    );
  }

  // Default to escrow if the config can't be read, so a config blip never hides
  // the escrow Pay Now button a pending order depends on.
  const config = await safeFetch(() => getPaymentConfig(cookie), {
    payment_mode: 'escrow',
    payment_at_handover: false,
    currency: 'NGN',
  });
  const handover = config.payment_at_handover;

  // Escrow: the order needs paying now. Handover: the order is placed unpaid
  // and paid at the door, so there is nothing to pay here.
  const needsPayment = !handover && order.status === 'pending_payment';

  return (
    <div className={styles.page}>
      <div className={styles.iconWrap}>{needsPayment ? <Clock size={32} /> : <CheckCircle2 size={32} />}</div>
      <h1 className={styles.title}>{needsPayment ? 'Order placed — payment needed' : 'Order placed!'}</h1>
      <p className={styles.orderId}>
        Order <strong>#{order.order_number ?? order.id}</strong> — total {formatNaira(order.total)}.
      </p>

      {handover && (
        <p className={styles.note}>
          You&apos;ll pay for this order when it reaches you — your rider will have it ready to hand over.
        </p>
      )}

      {needsPayment && <PayNowButton orderId={order.id} />}

      <div className={styles.actions}>
        <Link href="/app/marketplace" className={styles.primaryBtn}>
          Continue Shopping
        </Link>
        <Link href={`/app/orders/${order.id}`} className={styles.secondaryBtn}>
          View Order
        </Link>
      </div>
    </div>
  );
}
