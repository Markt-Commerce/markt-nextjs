import Link from 'next/link';
import { SlidersHorizontal, Store } from 'lucide-react';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { listShopCategories, listShops } from '@/lib/api/people';
import { getMyNiches } from '@/lib/api/feed';
import { safeFetch } from '@/lib/api/safe';
import { ShopCard } from '@/components/feed/ShopCard';
import { EmptyState, FilterChip, FilterRail, MButton, RailDivider, ScreenHeader, SearchField } from '@/components/m';
import { RightRail } from '../home/right-rail';
import home from '../home/home.module.css';
import styles from './shops.module.css';

const PER_PAGE = 20;
// Mobile's SORTS, minus "Nearest": the web has no location yet, and the API
// falls back to rating without one.
const SORTS = [
  { key: 'rating', label: 'Top rated' },
  { key: 'followers', label: 'Popular' },
  { key: 'recent', label: 'New' },
] as const;
type SortKey = (typeof SORTS)[number]['key'];

/** Mobile app/discoverShops.tsx. */
export default async function ShopsPage({ searchParams }: { searchParams: Promise<{ page?: string; q?: string; sort?: string; category?: string }> }) {
  await requireSession();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const sort: SortKey = (SORTS.find((s) => s.key === sp.sort)?.key ?? 'rating') as SortKey;
  const category = sp.category || undefined;
  const q = sp.q?.trim() || undefined;
  const cookie = await getForwardedCookie();

  const [list, categories, myNiches] = await Promise.all([
    safeFetch(() => listShops(cookie, { page, perPage: PER_PAGE, search: q, category, sortBy: sort }), null),
    safeFetch(() => listShopCategories(cookie), []),
    safeFetch(() => getMyNiches(cookie), []),
  ]);
  const shops = list?.shops ?? [];
  const href = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const next = { q, sort: sort === 'rating' ? undefined : sort, category, ...over };
    Object.entries(next).forEach(([k, v]) => v && p.set(k, v));
    const s = p.toString();
    return `/app/shops${s ? `?${s}` : ''}`;
  };
  const total = list?.pagination.total ?? 0;

  return (
    <div className={home.layout}>
      <section className={home.timeline} aria-label="Shops">
        <ScreenHeader title="Shops" back="/app/home" />

        <div className={styles.controls}>
          <SearchField placeholder="Search shops" defaultValue={q} hidden={{ sort: sort === 'rating' ? undefined : sort, category }} className={styles.search} />
          <FilterRail label="Sort and filter shops">
            <SlidersHorizontal size={14} strokeWidth={2} className={styles.railIcon} aria-hidden />
            {SORTS.map((s) => (
              <FilterChip key={s.key} tone="neutral" active={sort === s.key} href={href({ sort: s.key === 'rating' ? undefined : s.key, page: undefined })}>
                {s.label}
              </FilterChip>
            ))}
            {categories.length > 0 && <RailDivider />}
            {categories.length > 0 && (
              <FilterChip active={!category} href={href({ category: undefined, page: undefined })}>
                All
              </FilterChip>
            )}
            {categories.map((c) => (
              <FilterChip key={c.id} active={category === c.slug} href={href({ category: category === c.slug ? undefined : c.slug, page: undefined })}>
                {c.name}
              </FilterChip>
            ))}
          </FilterRail>
          {list && total > 0 && (
            <p className={styles.scope}>
              {total} {total === 1 ? 'shop' : 'shops'}
              {q ? ` matching “${q}”` : ''}
            </p>
          )}
        </div>

        {list === null ? (
          <EmptyState icon={Store} title="Couldn’t load shops" body="Check your connection and try again." action={<MButton href={href({})} variant="secondary" size="sm">Try again</MButton>} />
        ) : shops.length === 0 ? (
          <EmptyState
            icon={Store}
            title="No shops found"
            body={q || category ? 'Try a different search or category.' : 'Shops will appear here as sellers join.'}
            action={q || category ? <MButton href="/app/shops" variant="secondary" size="sm">Clear filters</MButton> : undefined}
          />
        ) : (
          <div className={styles.list}>
            {shops.map((s) => (
              <ShopCard key={s.id} shop={s} />
            ))}
          </div>
        )}

        {list && (list.pagination.has_prev || list.pagination.has_next) && (
          <nav className={home.pager} aria-label="Pages">
            {list.pagination.has_prev && (
              <Link href={href({ page: String(page - 1) })} className={home.pagerLink}>
                Previous
              </Link>
            )}
            {list.pagination.has_next && (
              <Link href={href({ page: String(page + 1) })} className={home.pagerLink}>
                Next
              </Link>
            )}
          </nav>
        )}
      </section>
      <RightRail myNiches={myNiches} />
    </div>
  );
}
