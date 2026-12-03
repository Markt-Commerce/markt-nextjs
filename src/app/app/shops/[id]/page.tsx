import { Award, MapPin, RotateCcw, ShieldCheck, Store, Truck } from 'lucide-react';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { getShop, getUserBadges, getUserRewards, listShopProducts } from '@/lib/api/people';
import { getMyNiches } from '@/lib/api/feed';
import { getUserPosts } from '@/lib/api/social';
import { safeFetch } from '@/lib/api/safe';
import { feedPostFromListPost } from '@/lib/types/feed';
import { shopProductImage } from '@/lib/types/people';
import { Avatar } from '@/components/feed/Avatar';
import { ProductGrid } from '@/components/feed/ProductGrid';
import { TierBadge } from '@/components/feed/TierBadge';
import { EmptyState, ScreenHeader, StatRow, TabBar, VerifiedBadge } from '@/components/m';
import { ShopActions, ShopHeaderActions } from './shop-actions';
import { ProfilePosts } from '../../u/[id]/profile-posts';
import { RightRail } from '../../home/right-rail';
import home from '../../home/home.module.css';
import styles from './shop.module.css';

type Tab = 'products' | 'posts';
const POLICY_ICONS: Record<string, typeof Truck> = { shipping: Truck, returns: RotateCcw };

/** Mobile app/shopDetails/[id].tsx. */
export default async function ShopPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const tab: Tab = (await searchParams).tab === 'posts' ? 'posts' : 'products';
  const viewer = await requireSession();
  const cookie = await getForwardedCookie();

  const [shop, myNiches] = await Promise.all([safeFetch(() => getShop(id, cookie), null), safeFetch(() => getMyNiches(cookie), [])]);

  if (!shop) {
    return (
      <div className={home.layout}>
        <section className={home.timeline}>
          <ScreenHeader title="Shop" back="/app/shops" />
          <EmptyState icon={Store} title="Shop not available" body="It may have closed, or the link is wrong." />
        </section>
        <RightRail myNiches={myNiches} />
      </div>
    );
  }

  const [products, posts, rewards, badges] = await Promise.all([
    tab === 'products' ? safeFetch(() => listShopProducts(shop.id, cookie), []) : Promise.resolve([]),
    tab === 'posts' ? safeFetch(() => getUserPosts(shop.user.id, cookie), null) : Promise.resolve(null),
    safeFetch(() => getUserRewards(shop.user.id, cookie), null),
    safeFetch(() => getUserBadges(shop.user.id, cookie), []),
  ]);
  const isOwn = shop.user?.id === viewer.id;
  const earned = badges.filter((b) => b.earned);
  const policies = Object.entries(shop.policies ?? {}).filter(([, v]) => typeof v === 'string' && v.trim());
  const address = [shop.shop_address?.formatted, shop.shop_address?.city, shop.shop_address?.state].filter(Boolean).join(', ');
  const tabHref = (t: Tab) => `/app/shops/${shop.id}${t === 'products' ? '' : `?tab=${t}`}`;

  return (
    <div className={home.layout}>
      <section className={home.timeline} aria-label={shop.shop_name}>
        <ScreenHeader
          title={shop.shop_name}
          back="/app/shops"
          right={<ShopHeaderActions shopId={shop.id} shopUserId={shop.user.id} username={shop.user.username} isOwn={isOwn} />}
        />

        <div className={styles.cover}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {shop.banner_url && <img src={shop.banner_url} alt="" />}
        </div>

        <div className={styles.profile}>
          <div className={styles.identity}>
            <span className={styles.avatar}>
              <Avatar src={shop.user?.profile_picture} name={shop.shop_name} size={96} />
            </span>
            <div className={styles.identityText}>
              <div className={styles.nameRow}>
                <h2>{shop.shop_name}</h2>
                {rewards?.tier && <TierBadge tier={rewards.tier} size="sm" />}
              </div>
              <div className={styles.ratingRow}>
                <strong>{shop.average_rating || 0}</strong>
                {shop.verification_status === 'verified' && <VerifiedBadge />}
              </div>
              {address && (
                <p className={styles.address}>
                  <MapPin size={14} /> {address}
                </p>
              )}
            </div>
          </div>

          <ShopActions
            shopUserId={shop.user.id}
            isOwn={isOwn}
            canFollow={shop.can_follow !== false}
            following={shop.is_followed ?? false}
            canChat={viewer.current_role === 'buyer'}
          />

          <StatRow
            stats={[
              { value: (shop.stats?.product_count ?? 0).toLocaleString(), label: 'Products' },
              { value: (shop.stats?.post_count ?? 0).toLocaleString(), label: 'Posts' },
              { value: (shop.stats?.follower_count ?? 0).toLocaleString(), label: 'Followers' },
            ]}
          />
        </div>

        {earned.length > 0 && (
          <div className={styles.block}>
            <h3 className={styles.blockTitle}>Badges earned</h3>
            <ul className={styles.badges}>
              {earned.map((b) => (
                <li key={b.slug} title={b.description}>
                  <span className={styles.badgeIcon}>
                    <Award size={18} />
                  </span>
                  {b.name}
                </li>
              ))}
            </ul>
          </div>
        )}

        {(shop.description || policies.length > 0) && (
          <div className={styles.block}>
            {shop.description && <p className={styles.about}>{shop.description}</p>}
            {policies.length > 0 && (
              <div className={styles.policies}>
                {policies.map(([k, v]) => {
                  const Icon = POLICY_ICONS[k] ?? ShieldCheck;
                  return (
                    <div key={k} className={styles.policy}>
                      <Icon size={17} />
                      <span>
                        <strong>{k.replace(/_/g, ' ')}</strong>
                        {v}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <TabBar
          label="Shop sections"
          tabs={[
            { href: tabHref('products'), label: 'Products', active: tab === 'products' },
            { href: tabHref('posts'), label: 'Posts', active: tab === 'posts' },
          ]}
        />

        {tab === 'products' && (
          <>
            <h3 className={styles.sectionTitle}>All Products</h3>
            {products.length ? (
              <ProductGrid
                showActions={viewer.current_role === 'buyer' && !isOwn}
                products={products.map((p) => ({
                  id: p.id,
                  name: p.name,
                  price: p.price,
                  compare_at_price: p.compare_at_price,
                  image: shopProductImage(p),
                  sellerUserId: shop.user.id,
                }))}
              />
            ) : (
              <p className={styles.emptyLine}>No products yet</p>
            )}
          </>
        )}

        {tab === 'posts' &&
          ((posts?.items.length ?? 0) > 0 ? (
            <div className={styles.posts}>
              <ProfilePosts posts={posts!.items.map(feedPostFromListPost)} viewerId={viewer.id} />
            </div>
          ) : (
            <p className={styles.emptyLine}>No posts yet</p>
          ))}
      </section>
      <RightRail myNiches={myNiches} />
    </div>
  );
}
