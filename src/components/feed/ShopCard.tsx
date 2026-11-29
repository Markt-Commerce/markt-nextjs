import Link from 'next/link';
import { MapPin, Package, Star } from 'lucide-react';
import { VerifiedBadge } from '@/components/m';
import type { ShopSummary } from '@/lib/types/people';
import { Avatar } from './Avatar';
import styles from './feed.module.css';

/**
 * Port of mobile's components/shops/ShopCard: a 104px cover (tinted when
 * there's no banner), the avatar straddling it, name + verified mark, two
 * lines of description, then rating and item count.
 */
export function ShopCard({ shop, distanceKm }: { shop: ShopSummary; distanceKm?: number | null }) {
  const name = shop.shop_name || shop.user?.username || 'Shop';
  const rating = shop.total_raters > 0 ? shop.average_rating : null;
  const products = shop.stats?.product_count ?? 0;
  const banner = shop.banner_url && /^https?:/.test(shop.banner_url) ? shop.banner_url : null;

  return (
    <Link href={`/app/shops/${shop.id}`} className={styles.shopCard} aria-label={`${name}${rating ? `, rated ${rating.toFixed(1)}` : ''}`}>
      <span className={styles.shopCover}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {banner && <img src={banner} alt="" loading="lazy" />}
      </span>
      <span className={styles.shopCardBody}>
        <span className={styles.shopCardTop}>
          <span className={styles.shopCardAvatar}>
            <Avatar src={shop.user?.profile_picture} name={name} size={56} />
          </span>
          {typeof distanceKm === 'number' && (
            <span className={styles.shopDistance}>
              <MapPin size={12} strokeWidth={2.2} /> {distanceKm < 10 ? `${distanceKm.toFixed(1)} km` : `${Math.round(distanceKm)} km`}
            </span>
          )}
        </span>
        <span className={styles.shopCardName}>
          <span>{name}</span>
          {shop.verification_status === 'verified' && <VerifiedBadge compact />}
        </span>
        {shop.description && <span className={styles.shopCardDesc}>{shop.description}</span>}
        <span className={styles.shopCardMeta}>
          {rating !== null ? (
            <span className={styles.shopCardRating}>
              <Star size={13} fill="currentColor" className={styles.starIcon} />
              <strong>{rating.toFixed(1)}</strong>
              <span>({shop.total_raters})</span>
            </span>
          ) : (
            <span>No ratings yet</span>
          )}
          {products > 0 && (
            <span className={styles.shopCardRating}>
              <Package size={13} strokeWidth={2} /> {products} {products === 1 ? 'item' : 'items'}
            </span>
          )}
        </span>
      </span>
    </Link>
  );
}
