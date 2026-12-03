import { requireSession } from '@/lib/api/session';
import { ScreenHeader } from '@/components/m';
import { Screen } from '@/components/m/Screen';
import { DangerZone } from '../danger-zone';
import styles from '../settings.module.css';

/** Mobile (settings)/deleteAccountScreen. */
export default async function DeleteAccountPage() {
  const user = await requireSession();
  return (
    <Screen label="Delete account">
      <ScreenHeader title="Delete account" back="/app/settings" />
      <div className={styles.body}>
        <DangerZone username={user.username} />
      </div>
    </Screen>
  );
}
