import Link from 'next/link';
import { ArrowUpDown, Users } from 'lucide-react';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { discoverNiches, getMyNiches } from '@/lib/api/feed';
import { safeFetch } from '@/lib/api/safe';
import type { Niche } from '@/lib/types/feed';
import { compactCount } from '@/lib/types/feed';
import { cn } from '@/lib/cn';
import { CommunityAvatar, FilterChip, FilterRail, MButton, ScreenHeader, SearchField } from '@/components/m';
import { JoinButton } from '../home/join-button';
import { RightRail } from '../home/right-rail';
import { CreateCommunityButton } from './create-button';
import home from '../home/home.module.css';
import styles from './communities.module.css';

const SORTS = [
  { key: 'trending', label: 'Trending' },
  { key: 'newest', label: 'Newest' },
  { key: 'members', label: 'Members' },
  { key: 'name', label: 'A–Z' },
] as const;
type Sort = (typeof SORTS)[number]['key'];
type Tab = 'home' | 'explore';

/** Mobile app/discoverNiches.tsx: Home (joined) / Explore (not joined). */
export default async function CommunitiesPage({ searchParams }: { searchParams: Promise<{ q?: string; tab?: string; sort?: string; page?: string }> }) {
  const user = await requireSession();
  const sp = await searchParams;
  const q = sp.q?.trim() || undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const sort: Sort = (SORTS.find((s) => s.key === sp.sort)?.key ?? 'trending') as Sort;
  const cookie = await getForwardedCookie();

  const mine = await safeFetch(() => getMyNiches(cookie, 50), [] as Niche[]);
  // Someone who hasn't joined anything lands on Explore, like a first open on mobile.
  const tab: Tab = sp.tab === 'explore' || sp.tab === 'home' ? sp.tab : mine.length ? 'home' : 'explore';
  const list = await safeFetch(
    () => discoverNiches(cookie, { search: q, page, perPage: 20, sort, membership: tab === 'home' ? 'joined' : 'not_joined' }),
    null
  );
  const items = list?.items ?? [];
  const hasNext = list?.pagination.has_next ?? false;
  const href = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    Object.entries({ tab, q, sort: sort === 'trending' ? undefined : sort, ...over }).forEach(([k, v]) => v && p.set(k, v));
    return `/app/communities?${p}`;
  };

  return (
    <div className={home.layout}>
      <section className={home.timeline} aria-label="Communities">
        <ScreenHeader title="Communities" back="/app/home" right={user.current_role === 'seller' ? <CreateCommunityButton /> : undefined} />

        <nav className={styles.tabs} aria-label="Communities">
          {(['home', 'explore'] as const).map((t) => (
            <Link key={t} href={href({ tab: t, page: undefined })} className={cn(styles.tab, tab === t && styles.tabOn)} aria-current={tab === t ? 'page' : undefined} scroll={false}>
              {t === 'home' ? 'Home' : 'Explore'}
              <span className={styles.tabBar} aria-hidden />
            </Link>
          ))}
        </nav>

        {mine.length > 0 && (
          <div className={styles.mine} aria-label="Your communities">
            {mine.map((n) => (
              <Link key={n.id} href={`/app/communities/${n.id}`} className={styles.mineCard} title={n.name}>
                <CommunityAvatar name={n.name} imageUrl={n.image_url} size={52} />
                <span>{n.name}</span>
              </Link>
            ))}
          </div>
        )}

        <div className={styles.controls}>
          <SearchField placeholder="Search communities" defaultValue={q} hidden={{ tab, sort: sort === 'trending' ? undefined : sort }} />
          <FilterRail label="Sort communities">
            <ArrowUpDown size={13} strokeWidth={2} className={styles.railIcon} aria-hidden />
            {SORTS.map((s) => (
              <FilterChip key={s.key} tone="neutral" active={sort === s.key} href={href({ sort: s.key === 'trending' ? undefined : s.key, page: undefined })}>
                {s.label}
              </FilterChip>
            ))}
          </FilterRail>
        </div>

        {items.map((n) => (
          <div key={n.id} className={styles.row}>
            <Link href={`/app/communities/${n.id}`} className={styles.rowLink} aria-label={`${n.name}, ${compactCount(n.member_count ?? 0) || 0} members`}>
              <CommunityAvatar name={n.name} imageUrl={n.image_url} size={48} />
              <span className={styles.rowText}>
                <span className={styles.rowName}>{n.name}</span>
                <span className={styles.rowMeta}>
                  <Users size={12} strokeWidth={2} /> {compactCount(n.member_count ?? 0) || 0} members
                </span>
                {n.description && <span className={styles.rowDesc}>{n.description}</span>}
              </span>
            </Link>
            <JoinButton nicheId={n.id} joined={tab === 'home' || !!n.is_member} name={n.name} />
          </div>
        ))}

        {items.length === 0 && (
          <div className={styles.empty}>
            <h2>{q ? 'Nothing matches that' : tab === 'home' ? 'You haven’t joined any communities' : 'No communities to show'}</h2>
            <p>
              {q ? 'Try a different word.' : tab === 'home' ? 'Find one in Explore and join it — you’ll see its posts in your feed.' : 'Check back soon, or start one yourself.'}
            </p>
            {!q && tab === 'home' && (
              <MButton href={href({ tab: 'explore' })} size="sm">
                Explore
              </MButton>
            )}
          </div>
        )}

        {(page > 1 || hasNext) && (
          <nav className={home.pager} aria-label="Pages">
            {page > 1 && (
              <Link href={href({ page: String(page - 1) })} className={home.pagerLink}>
                Previous
              </Link>
            )}
            {hasNext && (
              <Link href={href({ page: String(page + 1) })} className={home.pagerLink}>
                Next
              </Link>
            )}
          </nav>
        )}
      </section>

      <RightRail myNiches={mine} hideCommunities />
    </div>
  );
}
