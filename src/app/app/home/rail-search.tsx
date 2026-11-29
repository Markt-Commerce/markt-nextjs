'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import styles from './home.module.css';

export function RailSearch() {
  const router = useRouter();
  const [q, setQ] = useState('');
  return (
    <form
      role="search"
      className={styles.railSearch}
      onSubmit={(e) => {
        e.preventDefault();
        const term = q.trim();
        if (term) router.push(`/app/marketplace/search?q=${encodeURIComponent(term)}`);
      }}
    >
      <Search size={17} className={styles.railSearchIcon} />
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Markt" aria-label="Search Markt" />
    </form>
  );
}
