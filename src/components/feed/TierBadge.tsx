import { Star } from 'lucide-react';
import type { Tier } from '@/lib/types/people';
import styles from './feed.module.css';

/** Gamification tier pill — mobile's TierBadge (colour comes from the API). */
export function TierBadge({ tier, size = 'md' }: { tier: Pick<Tier, 'name' | 'stars' | 'color_hex'>; size?: 'sm' | 'md' }) {
  return (
    <span
      className={size === 'sm' ? styles.tierSm : styles.tier}
      style={{ ['--tier' as string]: tier.color_hex || 'var(--text-muted)' }}
      title={`${tier.name}${tier.stars ? ` · ${tier.stars} star${tier.stars === 1 ? '' : 's'}` : ''}`}
    >
      {tier.name}
      {tier.stars > 0 && (
        <span className={styles.tierStars} aria-label={`${tier.stars} stars`}>
          {Array.from({ length: tier.stars }, (_, i) => (
            <Star key={i} size={size === 'sm' ? 9 : 11} fill="currentColor" />
          ))}
        </span>
      )}
    </span>
  );
}
