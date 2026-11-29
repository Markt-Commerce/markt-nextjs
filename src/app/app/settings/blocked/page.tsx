import Link from 'next/link';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { listBlocked } from '@/lib/api/people';
import { safeFetch } from '@/lib/api/safe';
import { Avatar } from '@/components/feed/Avatar';
import { BackButton } from '@/components/feed/BackButton';
import { UnblockButton } from './unblock-button';
import home from '../../home/home.module.css';

export default async function BlockedAccountsPage() {
  await requireSession();
  const blocked = await safeFetch(async () => listBlocked(await getForwardedCookie()), null);

  return (
    <div className={home.layout}>
      <section className={home.timeline} aria-label="Blocked accounts">
        <div className={home.stickyHead}>
          <div className={home.backHead}>
            <BackButton fallback="/app/settings" />
            <div>
              <h1>Blocked accounts</h1>
              <p>Unblocking doesn’t restore a previous follow.</p>
            </div>
          </div>
        </div>
        {blocked === null && <p className={home.emptyNote}>Couldn’t load your blocked accounts.</p>}
        {blocked?.length === 0 && <p className={home.emptyNote}>You haven’t blocked anyone.</p>}
        {blocked?.map((b) => (
          <div key={b.user_id} className={home.communityRow}>
            <Link href={`/app/u/${encodeURIComponent(b.user_id)}`} className={home.communityLink}>
              <Avatar src={b.profile_picture} name={b.username} size={44} />
              <span className={home.communityText}>
                <span className={home.communityName}>@{b.username}</span>
                {b.blocked_at && <span className={home.communityMeta}>Blocked {new Date(b.blocked_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}</span>}
              </span>
            </Link>
            <UnblockButton userId={b.user_id} />
          </div>
        ))}
      </section>
    </div>
  );
}
