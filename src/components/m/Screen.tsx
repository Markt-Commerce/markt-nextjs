import type { ReactNode } from 'react';
import { getForwardedCookie } from '@/lib/api/session';
import { getMyNiches } from '@/lib/api/feed';
import { safeFetch } from '@/lib/api/safe';
import type { Niche } from '@/lib/types/feed';
import { RightRail } from '@/app/app/home/right-rail';
import home from '@/app/app/home/home.module.css';

/**
 * One mobile screen on the web: the 600px centre column (where the phone
 * layout lives, unchanged) and the X-style right rail beside it.
 */
export async function Screen({ children, label, rail = true }: { children: ReactNode; label: string; rail?: boolean }) {
  const myNiches = rail ? await safeFetch(async () => getMyNiches(await getForwardedCookie()), [] as Niche[]) : [];
  return (
    <div className={home.layout}>
      <section className={home.timeline} aria-label={label}>
        {children}
      </section>
      {rail && <RightRail myNiches={myNiches} />}
    </div>
  );
}
