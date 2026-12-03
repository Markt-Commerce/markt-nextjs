import Link from 'next/link';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { globalSearch } from '@/lib/api/search';
import { safeFetch } from '@/lib/api/safe';
import { feedPostFromListPost } from '@/lib/types/feed';
import { primaryImageUrl } from '@/lib/types/product';
import { Avatar } from '@/components/feed/Avatar';
import { ProductGrid } from '@/components/feed/ProductGrid';
import { EmptyState, SearchField, VerifiedBadge } from '@/components/m';
import { Screen } from '@/components/m/Screen';
import { ProfilePosts } from '../../u/[id]/profile-posts';
import { RequestBanner } from './request-banner';
import styles from './search.module.css';

type View = 'all' | 'sellers' | 'products' | 'posts';
const TITLES: Record<Exclude<View, 'all'>, string> = { sellers: 'Sellers', products: 'Products', posts: 'Posts' };

/** Mobile app/search.tsx — the Search tab. */
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; view?: string }> }) {
  const user = await requireSession();
  const sp = await searchParams;
  const term = sp.q?.trim() ?? '';
  const view: View = sp.view === 'sellers' || sp.view === 'products' || sp.view === 'posts' ? sp.view : 'all';
  const cookie = await getForwardedCookie();
  const res = term ? await safeFetch(() => globalSearch(term, cookie, 1, view === 'all' ? 6 : 30), null) : null;

  const sellers = res?.sellers ?? [];
  const products = res?.products ?? [];
  const posts = res?.posts ?? [];
  const show = (v: Exclude<View, 'all'>, n: number) => (view === 'all' || view === v) && n > 0;
  const nothing = !!res && sellers.length + products.length + posts.length === 0;
  const viewHref = (v: View) => `/app/marketplace/search?${new URLSearchParams({ q: term, ...(v !== 'all' ? { view: v } : {}) })}`;
  const isBuyer = user.current_role === 'buyer';

  const header = (v: Exclude<View, 'all'>, count: number) => (
    <div className={styles.sectionHead}>
      <h2>{TITLES[v]}</h2>
      {view === 'all' && (
        <Link href={viewHref(v)} className={count > 0 ? styles.viewAll : `${styles.viewAll} ${styles.viewAllOff}`} aria-disabled={count === 0}>
          View all <ChevronRight size={14} strokeWidth={2} />
        </Link>
      )}
    </div>
  );

  return (
    <Screen label="Search">
      <div className={styles.top}>
        <SearchField placeholder="Search products, sellers, posts…" defaultValue={term || undefined} hidden={{ view: view !== 'all' ? view : undefined }} />
        {isBuyer && <RequestBanner />}
        {view !== 'all' && term && (
          <div className={styles.filtered}>
            <Link href={viewHref('all')} className={styles.back}>
              <ChevronLeft size={14} strokeWidth={2} /> All results
            </Link>
            <span>
              {TITLES[view]} for “{term}”
            </span>
          </div>
        )}
      </div>

      {!term && <EmptyState icon={Search} title="Search Markt" body="Find products, shops and posts. Try “ankara”, “sneakers” or a shop’s name." />}

      {term && res === null && <EmptyState icon={Search} title="Search isn’t available right now" body="Try again in a moment." />}

      {nothing && view === 'all' && (
        <EmptyState icon={Search} title="No results found" body="Our search couldn’t find a match for your query. Try different keywords or explore trending categories." />
      )}

      {res && view !== 'all' && !show(view, view === 'sellers' ? sellers.length : view === 'products' ? products.length : posts.length) && (
        <div className={styles.filteredEmpty}>
          <h2>
            No {TITLES[view].toLowerCase()} for “{term}”
          </h2>
          <p>Try different keywords, or go back to all results.</p>
        </div>
      )}

      {show('sellers', sellers.length) && (
        <section className={styles.section}>
          {header('sellers', sellers.length)}
          <div className={styles.sellers}>
            {sellers.map((s) => (
              <Link key={s.id} href={`/app/shops/${s.id}`} className={styles.seller}>
                <Avatar src={s.profile_picture_url} name={s.shop_name} size={56} />
                <span className={styles.sellerText}>
                  <strong>
                    {s.shop_name} {s.verification_status === 'verified' && <VerifiedBadge compact />}
                  </strong>
                  <small>{s.total_products ? `${s.total_products} product${s.total_products === 1 ? '' : 's'}` : 'Curated store'}</small>
                </span>
                <ChevronRight size={20} strokeWidth={1} />
              </Link>
            ))}
          </div>
        </section>
      )}

      {show('products', products.length) && (
        <section className={styles.section}>
          {header('products', products.length)}
          <ProductGrid
            showActions={isBuyer}
            products={products.map((p) => ({
              id: p.id,
              name: p.name,
              price: p.price,
              compare_at_price: (p as { compare_at_price?: number | null }).compare_at_price,
              image: primaryImageUrl(p),
              sellerUserId: (p as { seller_user?: { id?: string } }).seller_user?.id,
            }))}
          />
        </section>
      )}

      {show('posts', posts.length) && (
        <section className={styles.section}>
          {header('posts', posts.length)}
          <ProfilePosts posts={posts.map(feedPostFromListPost)} viewerId={user.id} />
        </section>
      )}
    </Screen>
  );
}
