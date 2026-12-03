import { FileText } from 'lucide-react';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { listMyRequests, listRequests } from '@/lib/api/requests';
import { safeFetch } from '@/lib/api/safe';
import type { BuyerRequest } from '@/lib/types/request';
import { RequestCard } from '@/components/feed/RequestCard';
import { EmptyState, FilterChip, PageTitle, SearchField } from '@/components/m';
import { Screen } from '@/components/m/Screen';
import { NewRequestButton } from './new-request-button';
import styles from './requests.module.css';

type Filter = 'open' | 'all' | 'closed';

function isOpen(r: BuyerRequest) {
  const expired = r.expires_at ? new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(r.expires_at) ? r.expires_at : `${r.expires_at}Z`).getTime() < Date.now() : false;
  return r.status === 'OPEN' && !expired;
}

/** Mobile app/(tabs)/requests.tsx — buyers see theirs, sellers see buyers'. */
export default async function RequestsPage({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string }> }) {
  const user = await requireSession();
  const sp = await searchParams;
  const filter: Filter = sp.filter === 'all' || sp.filter === 'closed' ? sp.filter : 'open';
  const q = sp.q?.trim().toLowerCase() ?? '';
  const isBuyer = user.current_role === 'buyer';
  const cookie = await getForwardedCookie();
  const empty = { items: [] as BuyerRequest[], pagination: { page: 1, per_page: 50, total_items: 0, total_pages: 0 } };
  const data = await safeFetch(() => (isBuyer ? listMyRequests(cookie) : listRequests({ isBusiness: false, perPage: 50 }, cookie)), empty);

  // Same local filtering as mobile: the list is loaded in full.
  const items = data.items.filter((r) => {
    if (filter === 'open' && !isOpen(r)) return false;
    if (filter === 'closed' && isOpen(r)) return false;
    if (q && !`${r.title} ${r.description}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const href = (f: Filter) => `/app/requests?${new URLSearchParams({ ...(f !== 'open' ? { filter: f } : {}), ...(q ? { q } : {}) })}`;

  return (
    <Screen label="Requests">
      <PageTitle
        title={isBuyer ? 'My requests' : 'Buyer requests'}
        subtitle={isBuyer ? 'Tell sellers what you need. The ones who have it will message you.' : 'Open requests from buyers looking for what you sell.'}
        action={isBuyer ? <NewRequestButton /> : undefined}
      />
      <div className={styles.controls}>
        <SearchField placeholder="Search requests" defaultValue={sp.q} hidden={{ filter: filter !== 'open' ? filter : undefined }} />
        <div className={styles.filters} role="tablist" aria-label="Request status">
          {(['open', 'all', 'closed'] as const).map((f) => (
            <FilterChip key={f} href={href(f)} active={filter === f} tone="neutral">
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </FilterChip>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={q ? 'Nothing matches that' : isBuyer ? 'No requests yet' : filter === 'open' ? 'No open requests' : 'No requests'}
          body={
            q
              ? 'Try a different word.'
              : isBuyer
                ? 'Post what you’re looking for and sellers who have it will reach out.'
                : 'When buyers ask for something, it shows up here.'
          }
          action={isBuyer && !q ? <NewRequestButton label="Create a request" /> : undefined}
        />
      ) : (
        <div className={styles.list}>
          {items.map((r) => (
            <RequestCard key={r.id} request={r} viewerId={user.id} canMessage={!isBuyer} />
          ))}
        </div>
      )}
    </Screen>
  );
}

