import Link from 'next/link';
import { Plus } from 'lucide-react';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { getFeedPage, getMyNiches, getNiche, isMainTab } from '@/lib/api/feed';
import { listMyProducts } from '@/lib/api/products';
import { safeFetch } from '@/lib/api/safe';
import { primaryImageUrl } from '@/lib/types/product';
import { MAIN_FEED_TABS, MAIN_TAB_LABELS, type Niche } from '@/lib/types/feed';
import { FeedList } from '@/components/feed/FeedList';
import { cn } from '@/lib/cn';
import { HomeComposer } from './composer';
import { RightRail } from './right-rail';
import { JoinButton } from './join-button';
import styles from './home.module.css';

interface Search {
  tab?: string;
  compose?: string;
  fresh?: string;
}

export default async function HomePage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const tab = sp.tab?.trim() || 'for_you';
  const user = await requireSession();
  const cookie = await getForwardedCookie();

  const [feed, myNiches, myProducts] = await Promise.all([
    // `fresh` is set right after the user posts, so the personalised feed is
    // rebuilt instead of served from the server's 30-minute cache.
    safeFetch(() => getFeedPage(tab, 1, cookie, !!sp.fresh), null),
    safeFetch(() => getMyNiches(cookie), [] as Niche[]),
    user.current_role === 'seller' ? safeFetch(() => listMyProducts(cookie), []) : Promise.resolve([]),
  ]);

  // A community tab opened from a post's label, for a community the user
  // hasn't joined: still show it as a tab, with a Join button.
  const joined = myNiches.some((n) => n.id === tab);
  const visiting = !isMainTab(tab) && !joined ? await safeFetch(() => getNiche(tab, cookie), null) : null;
  const niches = visiting ? [...myNiches, visiting] : myNiches;
  const current = niches.find((n) => n.id === tab);

  const tabs = [...MAIN_FEED_TABS.map((id) => ({ id, label: MAIN_TAB_LABELS[id] })), ...niches.map((n) => ({ id: n.id, label: n.name }))];
  const taggable = myProducts.map((p) => ({ id: p.id, name: p.name, price: p.price, image: primaryImageUrl(p) }));

  return (
    <div className={styles.layout}>
      <section className={styles.timeline} aria-label="Home timeline">
        <div className={styles.stickyHead}>
          <nav className={styles.tabs} aria-label="Feeds">
            {tabs.map((t) => (
              <Link
                key={t.id}
                href={t.id === 'for_you' ? '/app/home' : `/app/home?tab=${encodeURIComponent(t.id)}`}
                className={cn(styles.tab, t.id === tab && styles.tabActive)}
                aria-current={t.id === tab ? 'page' : undefined}
                scroll={false}
              >
                <span className={styles.tabText}>{t.label}</span>
              </Link>
            ))}
          </nav>
          <Link href="/app/communities" className={styles.tabAdd} aria-label="Find communities to add as tabs" title="Find communities">
            <Plus size={20} />
          </Link>
        </div>

        {current && !isMainTab(tab) && (
          <div className={styles.nicheBanner}>
            <div className={styles.nicheBannerText}>
              <h1>{current.name}</h1>
              {current.description && <p>{current.description}</p>}
              {typeof current.member_count === 'number' && (
                <span className={styles.nicheStat}>
                  {current.member_count.toLocaleString()} {current.member_count === 1 ? 'member' : 'members'}
                </span>
              )}
            </div>
            <JoinButton nicheId={current.id} joined={joined} />
          </div>
        )}

        {(isMainTab(tab) || joined) && (
          <HomeComposer
            key={tab}
            products={taggable}
            avatarUrl={user.profile_picture_url}
            name={user.username}
            nicheId={isMainTab(tab) ? undefined : tab}
            nicheName={isMainTab(tab) ? undefined : current?.name}
          />
        )}

        <FeedList
          key={`${tab}:${sp.fresh ?? ''}`}
          tab={tab}
          initial={feed}
          viewerId={user.id}
          viewerIsBuyer={user.current_role === 'buyer'}
          emptyTitle={tab === 'following' ? 'Expand your circle' : isMainTab(tab) ? 'Your feed is warming up' : 'No posts here yet'}
          emptyBody={
            tab === 'following'
              ? 'Follow shops and people — what they post and list will show up here.'
              : isMainTab(tab)
                ? 'Join a few communities and follow shops you like — their posts and products will show up here.'
                : 'Be the first to share something with this community.'
          }
        />
      </section>

      <RightRail myNiches={myNiches} />
    </div>
  );
}
