import Link from 'next/link';
import { Award, Flame, Lock, Medal, Sparkles, Trophy } from 'lucide-react';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { getLeaderboard, getMyRewards, getPointsHistory, getTiers, getUserBadges } from '@/lib/api/people';
import { getMyNiches } from '@/lib/api/feed';
import { safeFetch } from '@/lib/api/safe';
import { compactAge } from '@/lib/types/feed';
import { humanizeReason } from '@/lib/types/people';
import { cn } from '@/lib/cn';
import { Avatar } from '@/components/feed/Avatar';
import { TierBadge } from '@/components/feed/TierBadge';
import { RightRail } from '../home/right-rail';
import home from '../home/home.module.css';
import styles from './rewards.module.css';

type Tab = 'leaderboard' | 'activity' | 'badges';

/** Mobile's gamification hub, leaderboard and points history on one page. */
export default async function RewardsPage({ searchParams }: { searchParams: Promise<{ tab?: string; period?: string }> }) {
  const sp = await searchParams;
  const tab: Tab = sp.tab === 'activity' || sp.tab === 'badges' ? sp.tab : 'leaderboard';
  const period = sp.period === 'alltime' ? 'alltime' : 'weekly';
  const user = await requireSession();
  const cookie = await getForwardedCookie();

  const [me, tiers, myNiches, board, history, badges] = await Promise.all([
    safeFetch(() => getMyRewards(cookie), null),
    safeFetch(() => getTiers(cookie), []),
    safeFetch(() => getMyNiches(cookie), []),
    tab === 'leaderboard' ? safeFetch(() => getLeaderboard(cookie, period), null) : Promise.resolve(null),
    tab === 'activity' ? safeFetch(() => getPointsHistory(cookie), null) : Promise.resolve(null),
    tab === 'badges' ? safeFetch(() => getUserBadges(user.id, cookie), []) : Promise.resolve([]),
  ]);

  const nextTier = me ? [...tiers].sort((a, b) => a.min_lifetime_points - b.min_lifetime_points).find((t) => t.min_lifetime_points > me.lifetime_points) : undefined;
  const tabHref = (t: Tab, p = period) => `/app/rewards?${new URLSearchParams({ ...(t !== 'leaderboard' ? { tab: t } : {}), ...(t === 'leaderboard' && p !== 'weekly' ? { period: p } : {}) })}`;

  return (
    <div className={home.layout}>
      <section className={home.timeline} aria-label="Rewards">
        <div className={home.stickyHead}>
          <div className={home.pageHead}>
            <h1>Rewards</h1>
            <p>Earn points for selling, buying, posting and showing up.</p>
          </div>
        </div>

        {!me ? (
          <p className={home.emptyNote}>Rewards aren’t available right now.</p>
        ) : (
          <div className={styles.hero} style={{ ['--tier' as string]: me.tier.color_hex }}>
            <div className={styles.heroTop}>
              <span className={styles.heroIcon}>
                <Trophy size={22} />
              </span>
              <div>
                <TierBadge tier={me.tier} />
                <p className={styles.points}>
                  {me.lifetime_points.toLocaleString()} <span>lifetime points</span>
                </p>
              </div>
            </div>
            {nextTier ? (
              <>
                <div className={styles.progress} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((me.tier.progress_to_next ?? 0) * 100)}>
                  <span style={{ width: `${Math.max(2, Math.round((me.tier.progress_to_next ?? 0) * 100))}%` }} />
                </div>
                <p className={styles.next}>
                  {(me.tier.points_to_next_tier ?? nextTier.min_lifetime_points - me.lifetime_points).toLocaleString()} points to <strong>{nextTier.name}</strong>
                </p>
              </>
            ) : (
              <p className={styles.next}>You’re at the top tier.</p>
            )}
            <dl className={styles.stats}>
              <div>
                <dt><Sparkles size={15} /> Available</dt>
                <dd>{me.available_points.toLocaleString()}</dd>
              </div>
              <div>
                <dt><Medal size={15} /> This week</dt>
                <dd>{me.weekly_points.toLocaleString()}</dd>
              </div>
              <div>
                <dt><Flame size={15} /> Streak</dt>
                <dd>
                  {me.streak.days} {me.streak.days === 1 ? 'day' : 'days'}
                </dd>
              </div>
              <div>
                <dt><Award size={15} /> Badges</dt>
                <dd>
                  {me.badges_earned}/{me.badges_total}
                </dd>
              </div>
            </dl>
            {me.weekly_rank?.rank && (
              <p className={styles.rank}>
                #{me.weekly_rank.rank} of {me.weekly_rank.out_of.toLocaleString()} this week
              </p>
            )}
          </div>
        )}

        <nav className={styles.tabs} aria-label="Rewards sections">
          {(['leaderboard', 'badges', 'activity'] as Tab[]).map((t) => (
            <Link key={t} href={tabHref(t)} className={cn(home.tab, tab === t && home.tabActive)} scroll={false}>
              <span className={home.tabText}>{t === 'leaderboard' ? 'Leaderboard' : t === 'badges' ? 'Badges' : 'Activity'}</span>
            </Link>
          ))}
        </nav>

        {tab === 'leaderboard' && (
          <>
            <div className={styles.periods}>
              {(['weekly', 'alltime'] as const).map((p) => (
                <Link key={p} href={tabHref('leaderboard', p)} className={cn(styles.period, period === p && styles.periodOn)} scroll={false}>
                  {p === 'weekly' ? 'This week' : 'All time'}
                </Link>
              ))}
            </div>
            {me?.opt_out_leaderboard && <p className={styles.note}>You’ve opted out of the leaderboard, so you won’t appear in it.</p>}
            <ol className={styles.board}>
              {(board?.items ?? []).map((r) => (
                <li key={r.user_id} className={cn(styles.boardRow, r.user_id === user.id && styles.boardMe)}>
                  <span className={cn(styles.rankNum, r.rank <= 3 && styles[`rank${r.rank}` as keyof typeof styles])}>{r.rank}</span>
                  <Link href={`/app/u/${encodeURIComponent(r.user_id)}`} className={styles.boardUser}>
                    <Avatar src={r.profile_picture} name={r.username} size={36} />
                    <span>
                      <strong>{r.username}</strong>
                      <small>{r.tier.replace(/_/g, ' ')}</small>
                    </span>
                  </Link>
                  <span className={styles.boardPts}>{r.points.toLocaleString()} pts</span>
                </li>
              ))}
            </ol>
            {board && board.items.length === 0 && <p className={home.emptyNote}>No one’s on the board yet. Be first.</p>}
            {!board && <p className={home.emptyNote}>Couldn’t load the leaderboard.</p>}
          </>
        )}

        {tab === 'badges' && (
          <ul className={styles.badgeGrid}>
            {badges
              .sort((a, b) => Number(b.earned) - Number(a.earned) || b.priority - a.priority)
              .map((b) => (
                <li key={b.slug} className={cn(styles.badgeCard, !b.earned && styles.badgeLocked)}>
                  <span className={styles.badgeIcon}>{b.earned ? <Award size={22} /> : <Lock size={18} />}</span>
                  <strong>{b.name}</strong>
                  <span>{b.description}</span>
                  {!b.earned && b.progress > 0 && (
                    <span className={styles.badgeProgress}>
                      <span style={{ width: `${Math.round(b.progress * 100)}%` }} />
                    </span>
                  )}
                </li>
              ))}
            {badges.length === 0 && <p className={home.emptyNote}>No badges to show.</p>}
          </ul>
        )}

        {tab === 'activity' && (
          <>
            <ul className={styles.history}>
              {(history?.items ?? []).map((h) => (
                <li key={h.id}>
                  <span className={h.delta >= 0 ? styles.plus : styles.minus}>
                    {h.delta >= 0 ? '+' : ''}
                    {h.delta}
                  </span>
                  <span className={styles.historyText}>
                    <strong>{humanizeReason(h.reason)}</strong>
                    <small>
                      {compactAge(h.created_at)} ago · balance {h.balance_after.toLocaleString()}
                    </small>
                  </span>
                </li>
              ))}
            </ul>
            {history && history.items.length === 0 && <p className={home.emptyNote}>No points yet. Post, buy or sell to start earning.</p>}
          </>
        )}
      </section>
      <RightRail myNiches={myNiches} />
    </div>
  );
}
