import { requireSession } from '@/lib/api/session';
import { ScreenHeader } from '@/components/m';
import { Screen } from '@/components/m/Screen';
import { RolePanel } from '../role-panel';
import styles from '../settings.module.css';

/** Buyer / seller accounts — mobile's Role Overview rows lead here. */
export default async function AccountTypePage() {
  const user = await requireSession();
  return (
    <Screen label="Account type">
      <ScreenHeader title="Account type" back="/app/profile" />
      <div className={styles.body}>
        <p className={styles.lede}>Markt supports buying and selling from one account. Switch any time.</p>
        <RolePanel user={user} />
      </div>
    </Screen>
  );
}
