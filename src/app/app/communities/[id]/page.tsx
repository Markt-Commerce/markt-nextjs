import { Users } from 'lucide-react';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { getFeedPage, getMyNiches, getNiche } from '@/lib/api/feed';
import { safeFetch } from '@/lib/api/safe';
import type { Niche } from '@/lib/types/feed';
import { FeedList } from '@/components/feed/FeedList';
import { BackButton } from '@/components/feed/BackButton';
import { CommunityAvatar, EmptyState, ScreenHeader } from '@/components/m';
import { JoinButton } from '../../home/join-button';
import { RightRail } from '../../home/right-rail';
import { PostHereButton } from './post-here';
import home from '../../home/home.module.css';
import styles from './niche.module.css';

/** Mobile app/niches/[id].tsx. */
export default async function CommunityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireSession();
  const cookie = await getForwardedCookie();
  const [niche, mine, feed] = await Promise.all([
    safeFetch(() => getNiche(id, cookie), null),
    safeFetch(() => getMyNiches(cookie, 50), [] as Niche[]),
    safeFetch(() => getFeedPage(id, 1, cookie), null),
  ]);

  if (!niche) {
    return (
      <div className={home.layout}>
        <section className={home.timeline}>
          <ScreenHeader title="Community" back="/app/communities" />
          <EmptyState icon={Users} title="Community not found" body="It may have been archived, or it’s private." />
        </section>
        <RightRail myNiches={mine} />
      </div>
    );
  }

  const joined = mine.some((n) => n.id === niche.id) || !!niche.is_member;
  const role = user.current_role;
  const canPost = joined && (role === 'seller' ? niche.allow_seller_posts !== false : niche.allow_buyer_posts !== false);
  const whoPosts =
    niche.allow_buyer_posts !== false && niche.allow_seller_posts !== false
      ? 'Buyers and sellers can post'
      : niche.allow_buyer_posts !== false
        ? 'Buyers can post'
        : 'Sellers can post';
  const banner = niche.banner_url && /^https?:/.test(niche.banner_url) ? niche.banner_url : null;

  return (
    <div className={home.layout}>
      <section className={home.timeline} aria-label={niche.name}>
        <div className={styles.banner}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {banner && <img src={banner} alt="" />}
          <span className={styles.back}>
            <BackButton fallback="/app/communities" />
          </span>
        </div>

        <div className={styles.head}>
          <div className={styles.avatarRow}>
            <span className={styles.avatarFrame}>
              <CommunityAvatar name={niche.name} imageUrl={niche.image_url} size={72} />
            </span>
            {canPost && <PostHereButton nicheId={niche.id} />}
          </div>
          <h1 className={styles.name}>{niche.name}</h1>
          <p className={styles.meta}>
            <Users size={13} /> {niche.member_count ?? 0} members · {niche.post_count ?? 0} posts
          </p>
          {niche.description && <p className={styles.desc}>{niche.description}</p>}
          <p className={styles.who}>{whoPosts}</p>
          <JoinButton nicheId={niche.id} joined={joined} variant="block" name={niche.name} />
        </div>

        <FeedList
          tab={niche.id}
          initial={feed}
          viewerId={user.id}
          viewerIsBuyer={role === 'buyer'}
          emptyTitle="No posts yet"
          emptyBody={joined ? 'Be the first to share something here.' : 'Join to post and see what members share.'}
        />
      </section>
      <RightRail myNiches={mine} />
    </div>
  );
}
