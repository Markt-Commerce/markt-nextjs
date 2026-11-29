import Link from 'next/link';
import { ImageIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatNaira } from '@/lib/types/business';
import { formatStatus, statusTone } from '@/lib/types/order';
import styles from './orders.module.css';

const TONE: Record<string, string> = {
  positive: styles.tonePositive,
  attention: styles.toneAttention,
  negative: styles.toneNegative,
  neutral: styles.toneNeutral,
};

/** Port of mobile components/orderCard: 56px thumb, title, subtitle, price + status chip. */
export function OrderRow({
  href,
  title,
  subtitle,
  price,
  status,
  image,
}: {
  href: string;
  title: string;
  subtitle?: string;
  price: number;
  status: string;
  image?: string | null;
}) {
  return (
    <Link href={href} className={styles.row}>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className={styles.thumb} />
      ) : (
        <span className={styles.thumb}>
          <ImageIcon size={18} strokeWidth={1.8} />
        </span>
      )}
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
        <span className={styles.meta}>
          <strong>{formatNaira(price)}</strong>
          <span className={cn(styles.chip, TONE[statusTone(status)])}>{formatStatus(status)}</span>
        </span>
      </span>
    </Link>
  );
}
