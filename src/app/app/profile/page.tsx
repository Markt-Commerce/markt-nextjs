import Link from 'next/link';
import { ArrowRightLeft, Briefcase, Building2, ChevronRight, CircleUserRound, LayoutGrid, MapPin, Settings, ShieldCheck, Trophy } from 'lucide-react';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { getBusinessConfig } from '@/lib/api/business';
import { getMyRewards } from '@/lib/api/people';
import { safeFetch } from '@/lib/api/safe';
import { Avatar } from '@/components/feed/Avatar';
import { TierBadge } from '@/components/feed/TierBadge';
import { SettingsRow, SettingsSection } from '@/components/m';
import { Screen } from '@/components/m/Screen';
import { switchRoleAction } from '../settings/actions';
import { switchModeAction } from '../business/actions';
import styles from './hub.module.css';

/** Mobile app/(tabs)/profile.tsx — the account hub. */
export default async function ProfileHubPage() {
  const user = await requireSession();
  const cookie = await getForwardedCookie();
  const [rewards, business] = await Promise.all([safeFetch(() => getMyRewards(cookie), null), getBusinessConfig()]);
  const role = user.current_role;
  const dual = user.is_buyer && user.is_seller;
  const displayName = role === 'buyer' ? user.buyer_account?.buyername ?? user.username : user.seller_account?.shop_name ?? user.username;
  const other = role === 'buyer' ? 'seller' : 'buyer';

  return (
    <Screen label="Profile">
      <div className={styles.identity}>
        <Avatar src={user.profile_picture_url} name={displayName} size={88} />
        <h1>{displayName}</h1>
        <p>@{user.username}</p>
        <span className={styles.roleChip}>{role}</span>
        <div className={styles.actions}>
          <Link href="/app/profile/edit" className={styles.secondary}>
            Edit profile
          </Link>
          {dual ? (
            <form action={switchRoleAction} className={styles.formFill}>
              <button type="submit" className={styles.ink}>
                <ArrowRightLeft size={15} strokeWidth={2.2} /> {other === 'seller' ? 'Seller' : 'Buyer'} mode
              </button>
            </form>
          ) : (
            <Link href="/app/settings/account-type" className={styles.ink}>
              <ArrowRightLeft size={15} strokeWidth={2.2} /> Create {other}
            </Link>
          )}
        </div>
      </div>

      {rewards && (
        <Link href="/app/rewards" className={styles.strip}>
          <span className={styles.stripIcon}>
            <Trophy size={18} />
          </span>
          <span className={styles.stripText}>
            <span className={styles.stripTop}>
              <TierBadge tier={rewards.tier} size="sm" />
              <strong>{rewards.lifetime_points.toLocaleString()} pts</strong>
            </span>
            <span className={styles.stripBar}>
              <span style={{ width: `${Math.max(3, Math.round((rewards.tier.progress_to_next ?? 0) * 100))}%` }} />
            </span>
            <span className={styles.stripMeta}>
              {rewards.badges_earned}/{rewards.badges_total} badges · {rewards.streak.days}-day streak
            </span>
          </span>
          <ChevronRight size={18} className={styles.stripChevron} />
        </Link>
      )}

      <SettingsSection title="Role Overview">
        <SettingsRow
          icon={CircleUserRound}
          title="Buyer Identity"
          subtitle={user.is_buyer ? `Set up as ${user.buyer_account?.buyername ?? user.username}.` : 'No buyer account created yet.'}
          href="/app/settings/account-type"
        />
        <SettingsRow
          icon={Briefcase}
          title="Seller Identity"
          subtitle={user.is_seller ? `Trading as ${user.seller_account?.shop_name ?? user.username}.` : 'No seller account created yet.'}
          href={user.is_seller && user.seller_account?.id ? `/app/shops/${user.seller_account.id}` : '/app/settings/account-type'}
        />
      </SettingsSection>

      {business.features.enabled && (
        <SettingsSection title="Markt Business">
          <form action={switchModeAction.bind(null, 'business')}>
            <button type="submit" className={styles.rowButton}>
              <SettingsRow icon={Building2} title="Markt Business" subtitle="Buy and sell with other businesses" trailing={<ChevronRight size={18} className={styles.stripChevron} />} />
            </button>
          </form>
        </SettingsSection>
      )}

      <SettingsSection title="Account Navigation">
        <SettingsRow icon={Trophy} title="Rewards & Badges" href="/app/rewards" />
        {role === 'buyer' && <SettingsRow icon={MapPin} title="Addresses" href="/app/settings/addresses" />}
        <SettingsRow icon={Settings} title="Settings" href="/app/settings" />
        <SettingsRow icon={LayoutGrid} title="My Niches" href="/app/communities?tab=home" />
        <SettingsRow icon={ShieldCheck} title="Help & Policies" href="/app/support" />
      </SettingsSection>
      <div className={styles.end} />
    </Screen>
  );
}
