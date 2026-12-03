import Link from 'next/link';
import { BadgeCheck, CalendarDays, Star, Store } from 'lucide-react';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { getPublicProfile, getUserRewards, listShopProducts } from '@/lib/api/people';
import { getMyNiches } from '@/lib/api/feed';
import { getUserPosts } from '@/lib/api/social';
import { safeFetch } from '@/lib/api/safe';
import { feedPostFromListPost } from '@/lib/types/feed';
import { shopProductImage } from '@/lib/types/people';
import { cn } from '@/lib/cn';
import { Avatar } from '@/components/feed/Avatar';
import { BackButton } from '@/components/feed/BackButton';
import { ProductGrid } from '@/components/feed/ProductGrid';
import { TierBadge } from '@/components/feed/TierBadge';
import { ProfileActions } from './profile-actions';
import { ProfilePosts } from './profile-posts';
import { RightRail } from '../../home/right-rail';
import home from '../../home/home.module.css';
import styles from './profile.module.css';

type Tab = 'posts' | 'products';

export default async function ProfilePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab: tabParam } = await searchParams;
  const viewer = await requireSession();
  const cookie = await getForwardedCookie();

  const [profile, rewards, posts, myNiches] = await Promise.all([
    safeFetch(() => getPublicProfile(id, cookie), null),
    safeFetch(() => getUserRewards(id, cookie), null),
    safeFetch(() => getUserPosts(id, cookie), null),
    safeFetch(() => getMyNiches(cookie), []),
  ]);

  if (!profile) {
    return (
      <div className={home.layout}>
        <section className={home.timeline}>
          <div className={home.stickyHead}>
            <div className={home.backHead}>
              <BackButton fallback="/app/home" />
              <h1>Profile</h1>
            </div>
          </div>
          <p className={home.emptyNote}>This account doesn’t exist, or isn’t available to you.</p>
        </section>
        <RightRail myNiches={myNiches} />
      </div>
    );
  }

  const shop = profile.shop;
  const tab: Tab = tabParam === 'products' && shop ? 'products' : 'posts';
  const products = tab === 'products' && shop ? await safeFetch(() => listShopProducts(shop.id, cookie), []) : [];
  const isSelf = profile.is_self || profile.id === viewer.id;
  const joined = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(profile.joined_at) ? profile.joined_at : `${profile.joined_at}Z`);
  const tabHref = (t: Tab) => `/app/u/${encodeURIComponent(id)}${t === 'posts' ? '' : `?tab=${t}`}`;
  const feedPosts = (posts?.items ?? []).map(feedPostFromListPost);

  return (
    <div className={home.layout}>
      <section className={home.timeline} aria-label={`${profile.username}'s profile`}>
        <div className={home.stickyHead}>
          <div className={home.backHead}>
            <BackButton fallback="/app/home" />
            <div>
              <h1>{shop?.shop_name ?? profile.username}</h1>
              <p>
                {profile.posts_count} {profile.posts_count === 1 ? 'post' : 'posts'}
              </p>
            </div>
          </div>
        </div>

        <div className={styles.cover} aria-hidden />
        <div className={styles.head}>
          <div className={styles.avatarRing}>
            <Avatar src={profile.profile_picture} name={profile.username} size={128} />
          </div>
          <ProfileActions userId={profile.id} username={profile.username} isSelf={isSelf} following={profile.is_followed} />
        </div>

        <div className={styles.info}>
          <h2 className={styles.name}>
            {shop?.shop_name ?? profile.username}
            {shop?.verification_status === 'verified' && <BadgeCheck size={20} className={styles.verified} aria-label="Verified seller" />}
          </h2>
          <p className={styles.handle}>@{profile.username}</p>

          {rewards?.tier && (
            <div className={styles.badges}>
              <TierBadge tier={rewards.tier} />
              {rewards.badges.slice(0, 4).map((b) => (
                <span key={b.slug} className={styles.badge} title={b.description}>
                  {b.name}
                </span>
              ))}
            </div>
          )}

          {shop?.description && <p className={styles.bio}>{shop.description}</p>}

          <p className={styles.meta}>
            <span>
              <CalendarDays size={16} /> Joined {joined.toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })}
            </span>
            {profile.is_seller && (
              <span>
                <Store size={16} /> Seller
              </span>
            )}
          </p>

          <p className={styles.counts}>
            <span>
              <strong>{profile.following_count.toLocaleString()}</strong> Following
            </span>
            <span>
              <strong>{profile.followers_count.toLocaleString()}</strong> {profile.followers_count === 1 ? 'Follower' : 'Followers'}
            </span>
            {isSelf && rewards && (
              <Link href="/app/rewards">
                <strong>{rewards.lifetime_points.toLocaleString()}</strong> Points
              </Link>
            )}
          </p>

          {shop && (
            <Link href={`/app/shops/${shop.id}`} className={styles.shopCard}>
              <span className={styles.shopIcon}>
                <Store size={20} />
              </span>
              <span className={styles.shopText}>
                <strong>{shop.shop_name}</strong>
                <span>
                  {typeof shop.products_count === 'number' && `${shop.products_count} products`}
                  {shop.average_rating ? (
                    <>
                      {' · '}
                      <Star size={12} fill="currentColor" /> {shop.average_rating.toFixed(1)} ({shop.total_raters ?? 0})
                    </>
                  ) : null}
                </span>
              </span>
              <span className={styles.shopCta}>Visit shop</span>
            </Link>
          )}
        </div>

        <nav className={styles.tabs} aria-label="Profile sections">
          <Link href={tabHref('posts')} className={cn(home.tab, tab === 'posts' && home.tabActive)} scroll={false}>
            <span className={home.tabText}>Posts</span>
          </Link>
          {shop && (
            <Link href={tabHref('products')} className={cn(home.tab, tab === 'products' && home.tabActive)} scroll={false}>
              <span className={home.tabText}>Products</span>
            </Link>
          )}
        </nav>

        {tab === 'posts' &&
          (feedPosts.length ? (
            <ProfilePosts posts={feedPosts} viewerId={viewer.id} />
          ) : (
            <p className={home.emptyNote}>{isSelf ? 'You haven’t posted yet.' : `@${profile.username} hasn’t posted yet.`}</p>
          ))}

        {tab === 'products' &&
          (products.length ? (
            <ProductGrid
              products={products.map((p) => ({ id: p.id, name: p.name, price: p.price, compare_at_price: p.compare_at_price, image: shopProductImage(p) }))}
            />
          ) : (
            <p className={home.emptyNote}>No products listed yet.</p>
          ))}
      </section>

      <RightRail myNiches={myNiches} />
    </div>
  );
}
