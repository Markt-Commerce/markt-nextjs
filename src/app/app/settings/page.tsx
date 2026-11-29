import { Ban, Bookmark, Eye, HelpCircle, Info, Lock, LogOut, MapPin, ShieldCheck, Trash2, UserCog, Users } from 'lucide-react';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { getMyRewards } from '@/lib/api/people';
import { safeFetch } from '@/lib/api/safe';
import { logoutAction } from '@/app/auth/actions';
import { Avatar } from '@/components/feed/Avatar';
import { ScreenHeader, SettingsRow, SettingsSection } from '@/components/m';
import { Screen } from '@/components/m/Screen';
import { AppearanceRow, LeaderboardRow } from './settings-rows';
import styles from './settings.module.css';

/** Mobile app/(settings)/settingsProfileScreen.tsx. */
export default async function SettingsPage() {
  const user = await requireSession();
  const rewards = await safeFetch(async () => getMyRewards(await getForwardedCookie()), null);
  const displayName = user.current_role === 'buyer' ? user.buyer_account?.buyername ?? user.username : user.seller_account?.shop_name ?? user.username;

  return (
    <Screen label="Settings">
      <ScreenHeader title="Settings" back="/app/profile" />

      <div className={styles.identity}>
        <Avatar src={user.profile_picture_url} name={displayName} size={88} />
        <h2>{displayName}</h2>
        <p>@{user.username}</p>
        <div className={styles.chips}>
          <span className={styles.chipOn}>{user.current_role}</span>
          <span className={styles.chip}>English</span>
        </div>
      </div>

      <SettingsSection title="Account Controls">
        <SettingsRow icon={UserCog} title="Account Information" href="/app/profile/edit" />
        <SettingsRow icon={Lock} title="Password & Security" href="/auth/forgot-password" />
        <SettingsRow icon={Users} title="Account type" subtitle="Buyer and seller accounts" href="/app/settings/account-type" />
        {user.current_role === 'buyer' && <SettingsRow icon={MapPin} title="Addresses" href="/app/settings/addresses" />}
        <SettingsRow icon={Bookmark} title="Saved" href="/app/favorites" />
        <SettingsRow icon={Ban} title="Blocked accounts" href="/app/settings/blocked" />
        <SettingsRow icon={Eye} title="Privacy" subtitle="Who sees your profile and can message you" href="/app/settings/privacy" />
      </SettingsSection>

      <SettingsSection title="Preferences">
        <AppearanceRow />
        {rewards && <LeaderboardRow optedOut={rewards.opt_out_leaderboard} />}
      </SettingsSection>

      <SettingsSection title="Support & Legal">
        <SettingsRow icon={HelpCircle} title="Help Center" href="/app/support" />
        <SettingsRow icon={ShieldCheck} title="Contact us" href="/app/contact" />
        <SettingsRow icon={Lock} title="Terms of Use" href="/legal/terms" />
        <SettingsRow icon={Info} title="About Markt" href="/welcome" />
      </SettingsSection>

      <SettingsSection title="Danger Zone">
        <SettingsRow icon={Trash2} danger title="Delete account" subtitle="Permanently delete your account and personal data." href="/app/settings/delete" />
      </SettingsSection>

      <form action={logoutAction} className={styles.signOut}>
        <button type="submit">
          <LogOut size={18} strokeWidth={1.9} /> Sign out
        </button>
      </form>
    </Screen>
  );
}
