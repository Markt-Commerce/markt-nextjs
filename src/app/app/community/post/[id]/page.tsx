import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { getPost, getPostComments } from '@/lib/api/social';
import { getMyNiches } from '@/lib/api/feed';
import { getPublicProfile } from '@/lib/api/people';
import { safeFetch } from '@/lib/api/safe';
import { compactAge } from '@/lib/types/feed';
import { formatNaira } from '@/lib/types/business';
import { Avatar } from '@/components/feed/Avatar';
import { MediaGrid } from '@/components/feed/MediaGrid';
import { PostActions } from '@/components/feed/PostActions';
import { ContentMenu } from '@/components/feed/ContentMenu';
import { BackButton } from '@/components/feed/BackButton';
import { FollowButton } from '../../../home/follow-button';
import { RightRail } from '../../../home/right-rail';
import { CommentForm } from './comment-form';
import home from '../../../home/home.module.css';
import feed from '@/components/feed/feed.module.css';

export default async function PostDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cookie = await getForwardedCookie();
  const user = await requireSession();

  const [post, comments, myNiches] = await Promise.all([
    safeFetch(() => getPost(id, cookie), null),
    safeFetch(() => getPostComments(id, cookie), { items: [], pagination: { page: 1, per_page: 50, total_items: 0, total_pages: 0 } }),
    safeFetch(() => getMyNiches(cookie), []),
  ]);

  const header = (
    <div className={home.stickyHead}>
      <div className={home.backHead}>
        <BackButton fallback="/app/home" />
        <h1>Post</h1>
      </div>
    </div>
  );

  if (!post) {
    return (
      <div className={home.layout}>
        <section className={home.timeline}>
          {header}
          <p className={home.emptyNote}>This post isn’t available. It may have been deleted, or its author blocked.</p>
        </section>
        <RightRail myNiches={myNiches} />
      </div>
    );
  }

  const author = post.user?.username ?? 'User';
  const authorId = post.user?.id ?? post.user_id;
  const isOwn = authorId === user.id;
  const profile = isOwn ? null : await safeFetch(() => getPublicProfile(authorId, cookie), null);
  const media = (post.social_media ?? [])
    .map((m) => ({ url: m.media?.original_url ?? m.media?.thumbnail_url ?? '', type: m.media?.media_type, alt: m.media?.alt_text ?? undefined }))
    .filter((m) => m.url);
  const tagged = (post.products ?? []).flatMap((p) => (p.product ? [p.product] : []));
  const created = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(post.created_at) ? post.created_at : `${post.created_at}Z`);
  const likes = post.likes_count ?? post.like_count ?? 0;
  const commentCount = post.comments_count ?? post.comment_count ?? comments.items.length;
  const profileHref = `/app/u/${encodeURIComponent(authorId)}`;

  return (
    <div className={home.layout}>
      <section className={home.timeline} aria-label="Post">
        {header}

        <article className={feed.detail}>
          <header className={feed.detailHead}>
            <Link href={profileHref} aria-label={`${author}'s profile`}>
              <Avatar src={post.user?.profile_picture_url} name={author} size={44} />
            </Link>
            <Link href={profileHref} className={feed.detailAuthor}>
              <span className={feed.cardName}>{author}</span>
              <span className={feed.cardHandle}>@{author}</span>
            </Link>
            {!isOwn && <FollowButton userId={authorId} following={profile?.is_followed ?? false} />}
            <ContentMenu
              target={{ type: 'post', id: post.id, path: `/app/community/post/${post.id}`, authorId, authorName: author, isOwn, profileHref }}
            />
          </header>

          {post.caption && <p className={feed.detailCaption}>{post.caption}</p>}
          {media.length > 0 && <MediaGrid media={media} />}

          {tagged.map((product) => (
            <Link key={product.id} href={`/app/marketplace/product/${product.id}`} className={feed.taggedProduct}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={product.image_url || '/markt-mark.png'} alt="" className={feed.taggedThumb} />
              <span className={feed.taggedInfo}>
                <span className={feed.taggedName}>{product.name}</span>
                <span className={feed.taggedMeta}>
                  {product.is_available === false ? 'Currently unavailable' : formatNaira(product.price)}
                  {product.shop_name ? ` · ${product.shop_name}` : ''}
                </span>
              </span>
              <ChevronRight size={18} />
            </Link>
          ))}

          <p className={feed.detailMeta}>
            <time dateTime={created.toISOString()}>
              {created.toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit' })} ·{' '}
              {created.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
            </time>
            {post.niche_context?.niche_name && (
              <>
                {' · '}
                <Link href={`/app/communities/${encodeURIComponent(post.niche_context.niche_id)}`} className={feed.nicheLink}>
                  {post.niche_context.niche_name}
                </Link>
              </>
            )}
          </p>

          <PostActions postId={post.id} likes={likes} liked={post.liked_by_me ?? false} saved={post.is_saved ?? false} comments={commentCount} />
        </article>

        <CommentForm postId={post.id} avatarUrl={user.profile_picture_url} name={user.username} replyingTo={author} />

        <ol className={feed.thread} aria-label="Comments">
          {comments.items.map((c) => {
            const name = c.user?.username ?? 'User';
            const href = `/app/u/${encodeURIComponent(c.user?.id ?? c.user_id)}`;
            return (
              <li key={c.id} className={feed.comment}>
                <Link href={href} aria-label={`${name}'s profile`}>
                  <Avatar src={c.user?.profile_picture_url} name={name} size={40} />
                </Link>
                <div className={feed.cardBody}>
                  <div className={feed.cardHead}>
                    <Link href={href} className={feed.cardNameLink}>
                      <span className={feed.cardName}>{name}</span>
                      <span className={feed.cardHandle}>@{name}</span>
                    </Link>
                    <span className={feed.dot}>·</span>
                    <span className={feed.cardTime}>{compactAge(c.created_at)}</span>
                  </div>
                  <p className={feed.caption}>{c.content}</p>
                </div>
              </li>
            );
          })}
        </ol>
        {comments.items.length === 0 && <p className={home.emptyNote}>No comments yet. Start the conversation.</p>}
      </section>

      <RightRail myNiches={myNiches} />
    </div>
  );
}
