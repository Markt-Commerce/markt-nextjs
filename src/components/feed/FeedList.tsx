'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Compass, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import type { FeedItem, FeedPage } from '@/lib/types/feed';
import { loadFeedPageAction } from '@/app/app/home/actions';
import { PostCard } from './PostCard';
import { ProductCard } from './ProductCard';
import styles from './feed.module.css';

interface Props {
  tab: string;
  initial: FeedPage | null;
  viewerId: string;
  viewerIsBuyer: boolean;
  emptyTitle: string;
  emptyBody: string;
}

function dedupe(items: FeedItem[]) {
  const seen = new Set<string>();
  return items.filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)));
}

/**
 * The timeline. The server renders page one; further pages load as the
 * sentinel nears the viewport, through a Server Action (the API is only
 * reachable server-side, with the relayed session cookie).
 */
export function FeedList({ tab, initial, viewerId, viewerIsBuyer, emptyTitle, emptyBody }: Props) {
  const [items, setItems] = useState<FeedItem[]>(() => dedupe(initial?.items ?? []));
  const [page, setPage] = useState(initial?.pagination.page ?? 1);
  const [hasNext, setHasNext] = useState(initial?.pagination.has_next ?? false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initial ? '' : 'Could not load the feed.');
  // Reported items and blocked authors disappear at once; the server leaves
  // them out of every later response.
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [blocked, setBlocked] = useState<Set<string>>(() => new Set());
  const hide = useCallback((id: string) => setHidden((s) => new Set(s).add(id)), []);
  const blockAuthor = useCallback((uid: string) => setBlocked((s) => new Set(s).add(uid)), []);
  const sentinel = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  const loadMore = useCallback(async () => {
    if (busy.current || !hasNext) return;
    busy.current = true;
    setLoading(true);
    setError('');
    const res = await loadFeedPageAction(tab, page + 1);
    if ('error' in res) {
      setError(res.error);
    } else {
      setItems((prev) => dedupe([...prev, ...res.items]));
      setPage(res.pagination.page);
      setHasNext(res.pagination.has_next);
    }
    setLoading(false);
    busy.current = false;
  }, [tab, page, hasNext]);

  const retryFirst = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await loadFeedPageAction(tab, 1);
    if ('error' in res) setError(res.error);
    else {
      setItems(dedupe(res.items));
      setPage(1);
      setHasNext(res.pagination.has_next);
    }
    setLoading(false);
  }, [tab]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNext || error) return;
    const io = new IntersectionObserver((entries) => entries[0]?.isIntersecting && loadMore(), { rootMargin: '800px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore, hasNext, error]);

  if (items.length === 0 && !loading) {
    return error ? (
      <div className={styles.feedState}>
        <p>{error}</p>
        <button type="button" className={styles.retryBtn} onClick={retryFirst}>
          <RefreshCw size={15} /> Try again
        </button>
      </div>
    ) : (
      <div className={styles.feedEmpty}>
        <Compass size={40} strokeWidth={1.5} />
        <h2>{emptyTitle}</h2>
        <p>{emptyBody}</p>
        <Link href="/app/communities" className={styles.retryBtn}>
          Explore communities
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.feed}>
      {items.map((item) => {
        if (hidden.has(item.id)) return null;
        const authorId = item.type === 'post' ? item.user?.id : item.seller?.user?.id;
        if (authorId && blocked.has(authorId)) return null;
        return item.type === 'post' ? (
          <PostCard key={item.id} post={item} viewerId={viewerId} onHide={hide} onBlockAuthor={blockAuthor} />
        ) : item.type === 'product' ? (
          <ProductCard key={item.id} product={item} viewerId={viewerId} viewerIsBuyer={viewerIsBuyer} onHide={hide} onBlockAuthor={blockAuthor} />
        ) : null;
      })}

      <div ref={sentinel} />
      {loading && (
        <div className={styles.feedState} aria-live="polite">
          <span className={styles.spinner} /> Loading more
        </div>
      )}
      {error && items.length > 0 && (
        <div className={styles.feedState}>
          <p>{error}</p>
          <button type="button" className={styles.retryBtn} onClick={loadMore}>
            <RefreshCw size={15} /> Retry
          </button>
        </div>
      )}
      {!hasNext && !loading && items.length > 0 && <p className={styles.feedEnd}>You&apos;re all caught up</p>}
    </div>
  );
}
