import Link from 'next/link';
import { BadgeCheck } from 'lucide-react';
import { getForwardedCookie, getSession } from '@/lib/api/session';
import { discoverNiches, getTrendingShops } from '@/lib/api/feed';
import { safeFetch } from '@/lib/api/safe';
import type { Niche, TrendingShop } from '@/lib/types/feed';
import { Avatar } from '@/components/feed/Avatar';
import { RailSearch } from './rail-search';
import { FollowButton } from './follow-button';
import { JoinButton } from './join-button';
import styles from './home.module.css';

const SHOW = 5;

/** The X-style right column: search, your communities, who to follow. */
export async function RightRail({ myNiches, hideCommunities = false }: { myNiches: Niche[]; hideCommunities?: boolean }) {
  const cookie = await getForwardedCookie();
  const user = await getSession();
  const [shops, suggested] = await Promise.all([
    safeFetch(() => getTrendingShops(cookie), [] as TrendingShop[]),
    // Only needed when there are no joined communities to list instead.
    myNiches.length === 0 && !hideCommunities
      ? safeFetch(() => discoverNiches(cookie, { perPage: SHOW, sort: 'trending' }).then((r) => r.items), [] as Niche[])
      : Promise.resolve([] as Niche[]),
  ]);
  const toFollow = shops.filter((s) => s.user?.id && s.user.id !== user?.id).slice(0, SHOW);

  return (
    <aside className={styles.rightRail} aria-label="Discover">
      <div className={styles.rightRailInner}>
        <RailSearch />

        {!hideCommunities && (
          <section className={styles.railCard}>
            <h2 className={styles.railCardTitle}>{myNiches.length ? 'Your communities' : 'Communities to join'}</h2>
            {(myNiches.length ? myNiches.slice(0, SHOW) : suggested).map((n) => (
              <div key={n.id} className={styles.railRow}>
                <Link href={`/app/communities/${encodeURIComponent(n.id)}`} className={styles.railRowLink}>
                  <NicheMark niche={n} />
                  <span className={styles.railRowText}>
                    <span className={styles.railRowTitle}>{n.name}</span>
                    {typeof n.member_count === 'number' && (
                      <span className={styles.railRowMeta}>
                        {n.member_count.toLocaleString()} {n.member_count === 1 ? 'member' : 'members'}
                      </span>
                    )}
                  </span>
                </Link>
                {!myNiches.length && <JoinButton nicheId={n.id} joined={false} size="sm" />}
              </div>
            ))}
            {myNiches.length === 0 && suggested.length === 0 && <p className={styles.railEmpty}>No communities yet.</p>}
            <Link href="/app/communities" className={styles.railMore}>
              {myNiches.length ? 'Explore more communities' : 'Show more'}
            </Link>
          </section>
        )}

        {toFollow.length > 0 && (
          <section className={styles.railCard}>
            <h2 className={styles.railCardTitle}>Shops to follow</h2>
            {toFollow.map((s) => (
              <div key={s.id} className={styles.railRow}>
                <Avatar src={s.user?.profile_picture} name={s.shop_name} size={40} />
                <span className={styles.railRowText}>
                  <span className={styles.railRowTitle}>
                    {s.shop_name}
                    {s.verification_status === 'verified' && <BadgeCheck size={15} className={styles.verified} aria-label="Verified" />}
                  </span>
                  <span className={styles.railRowMeta}>
                    {s.user?.username ? `@${s.user.username}` : ''}
                    {s.stats?.follower_count ? ` · ${s.stats.follower_count.toLocaleString()} followers` : ''}
                  </span>
                </span>
                <FollowButton userId={s.user!.id} />
              </div>
            ))}
            <Link href="/app/marketplace" className={styles.railMore}>
              Browse the marketplace
            </Link>
          </section>
        )}

        <footer className={styles.railFooter}>
          <Link href="/legal/terms">Terms</Link>
          <Link href="/app/support">Help</Link>
          <Link href="/app/contact">Contact</Link>
          <span>© {new Date().getFullYear()} Markt</span>
        </footer>
      </div>
    </aside>
  );
}

export function NicheMark({ niche, size = 40 }: { niche: Niche; size?: number }) {
  const img = niche.image_url && /^https?:\/\//i.test(niche.image_url) ? niche.image_url : null;
  return (
    <span className={styles.nicheMark} style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden>
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt="" />
      ) : (
        niche.name.charAt(0).toUpperCase()
      )}
    </span>
  );
}
