'use client';

import { useState } from 'react';
import type { FeedPost } from '@/lib/types/feed';
import { PostCard } from '@/components/feed/PostCard';

/** A profile's posts, using the Home card (hides reported ones in place). */
export function ProfilePosts({ posts, viewerId }: { posts: FeedPost[]; viewerId: string }) {
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  return (
    <div>
      {posts
        .filter((p) => !hidden.has(p.id))
        .map((p) => (
          <PostCard key={p.id} post={p} viewerId={viewerId} onHide={(id) => setHidden((s) => new Set(s).add(id))} />
        ))}
    </div>
  );
}
