import { requireSession } from '@/lib/api/session';
import { ScreenHeader } from '@/components/m';
import { Screen } from '@/components/m/Screen';
import { AddressForm } from '../address-form';
import styles from '../settings.module.css';

/** Mobile (settings)/addressesScreen. */
export default async function AddressesPage() {
  const user = await requireSession();
  return (
    <Screen label="Addresses">
      <ScreenHeader title="Addresses" back="/app/settings" />
      <div className={styles.body}>
        <p className={styles.lede}>Where your orders are delivered. Sellers use their shop location instead.</p>
        <AddressForm address={user.address} />
      </div>
    </Screen>
  );
}
