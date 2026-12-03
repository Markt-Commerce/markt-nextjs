'use client';

import { useState, useSyncExternalStore, useTransition } from 'react';
import { Palette, Trophy } from 'lucide-react';
import { SettingsRow } from '@/components/m';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { getThemeServerSnapshot, getThemeSnapshot, subscribeTheme, toggleTheme } from '@/lib/theme-storage';
import { setLeaderboardAction } from './actions';

/** Appearance: tap to flip light/dark; value shows the current theme, as on mobile. */
export function AppearanceRow() {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getThemeServerSnapshot);
  return <SettingsRow icon={Palette} title="Appearance" value={theme === 'dark' ? 'DARK' : 'LIGHT'} onClick={toggleTheme} />;
}

export function LeaderboardRow({ optedOut }: { optedOut: boolean }) {
  const [shown, setShown] = useState(!optedOut);
  const [pending, start] = useTransition();
  return (
    <SettingsRow
      icon={Trophy}
      title="Show on leaderboard"
      subtitle="Let other users see your rank and username on the gamification leaderboard."
      trailing={
        <ToggleSwitch
          checked={shown}
          disabled={pending}
          onChange={(next: boolean) => {
            setShown(next);
            start(async () => {
              if (!(await setLeaderboardAction(!next)).ok) setShown(!next);
            });
          }}
          ariaLabel="Show on leaderboard"
        />
      }
    />
  );
}
