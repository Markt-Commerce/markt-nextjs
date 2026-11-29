'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Bookmark, Check, ChevronRight, Eye, Heart, MessageCircle, Send } from 'lucide-react';
import { cn } from '@/lib/cn';
import { compactAge, compactCount, watDateTime, type FeedPost } from '@/lib/types/feed';
import { formatNaira } from '@/lib/types/business';
import { likePostAction, setSavedAction } from '@/app/app/home/actions';
import { Avatar } from './Avatar';
import { ContentMenu } from './ContentMenu';
import { MediaGrid } from './MediaGrid';
import { useCardNavigation, useCopyLink } from './card-hooks';
import styles from './feed.module.css';

const CAPTION_CLAMP = 280;

interface Props {
  post: FeedPost;
  viewerId?: string;
  onHide?: (id: string) => void;
  onBlockAuthor?: (authorId: string) => void;
}

export function PostCard({ post, viewerId, onHide, onBlockAuthor }: Props) {
  const router = useRouter();
  const href = `/app/community/post/${post.id}`;
  const onCardClick = useCardNavigation(href);
  const [liked, setLiked] = useState(post.liked_by_me ?? false);
  const [likes, setLikes] = useState(post.likes_count);
  const [saved, setSaved] = useState(post.is_saved ?? false);
  const [expanded, setExpanded] = useState(false);
  const [, startTransition] = useTransition();
  const { copied, copy } = useCopyLink(href);

  const caption = post.caption?.trim() ?? '';
  const long = caption.length > CAPTION_CLAMP;
  const shownCaption = long && !expanded ? `${caption.slice(0, CAPTION_CLAMP).trimEnd()}…` : caption;

  const tags = (post.products ?? []).filter((t) => !!t.product);
  const tagged = tags[0]?.product ?? null;

  const toggleLike = () => {
    const next = !liked;
    setLiked(next);
    setLikes((c) => Math.max(0, c + (next ? 1 : -1)));
    startTransition(async () => {
      const { ok } = await likePostAction(post.id);
      if (!ok) {
        setLiked(!next);
        setLikes((c) => Math.max(0, c + (next ? -1 : 1)));
      }
    });
  };

  const toggleSave = () => {
    const next = !saved;
    setSaved(next);
    startTransition(async () => {
      const { ok } = await setSavedAction('post', post.id, next);
      if (!ok) setSaved(!next);
    });
  };

  const author = post.user?.username ?? 'Unknown';
  const profileHref = post.user?.id ? `/app/u/${encodeURIComponent(post.user.id)}` : undefined;

  return (
    <article className={styles.card} onClick={onCardClick} aria-label={`Post by ${author}`}>
      {profileHref ? (
        <Link href={profileHref} className={styles.cardAvatar} aria-label={`${author}'s profile`}>
          <Avatar src={post.user?.profile_picture} name={author} size={40} />
        </Link>
      ) : (
        <Avatar src={post.user?.profile_picture} name={author} size={40} className={styles.cardAvatar} />
      )}

      <div className={styles.cardBody}>
        <header className={styles.cardHead}>
          {profileHref ? (
            <Link href={profileHref} className={styles.cardNameLink}>
              <span className={styles.cardName}>{author}</span>
              <span className={styles.cardHandle}>@{author}</span>
            </Link>
          ) : (
            <span className={styles.cardName}>{author}</span>
          )}
          {post.niche && (
            <>
              <span className={styles.dot}>·</span>
              <Link href={`/app/communities/${encodeURIComponent(post.niche.id)}`} className={styles.nicheLink}>
                {post.niche.name}
              </Link>
            </>
          )}
          <span className={styles.dot}>·</span>
          {/* "3h" depends on the clock, so server and browser can disagree by a minute. */}
          <Link href={href} className={styles.cardTime} title={watDateTime(post.created_at)} suppressHydrationWarning>
            {compactAge(post.created_at)}
          </Link>
          <ContentMenu
            target={{
              type: 'post',
              id: post.id,
              path: href,
              authorId: post.user?.id,
              authorName: author,
              isOwn: !!viewerId && post.user?.id === viewerId,
              profileHref,
            }}
            onReported={() => onHide?.(post.id)}
            onBlocked={onBlockAuthor}
          />
        </header>

        {caption && (
          <p className={styles.caption}>
            {shownCaption}
            {long && (
              <button type="button" className={styles.showMore} onClick={() => setExpanded((e) => !e)}>
                {expanded ? ' Show less' : ' Show more'}
              </button>
            )}
          </p>
        )}

        {post.media?.length > 0 && <MediaGrid media={post.media.map((m) => ({ url: m.url, type: m.type }))} />}

        {tagged && (
          <Link href={`/app/marketplace/product/${tagged.id}`} className={styles.taggedProduct}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={tagged.image_url || '/Logo.png'} alt="" className={styles.taggedThumb} />
            <span className={styles.taggedInfo}>
              <span className={styles.taggedName}>{tagged.name}</span>
              <span className={styles.taggedMeta}>
                {tagged.is_available === false ? 'Currently unavailable' : formatNaira(tagged.price)}
                {tags.length > 1 ? ` · +${tags.length - 1} more` : ''}
              </span>
            </span>
            <ChevronRight size={18} />
          </Link>
        )}

        {/* Mobile PostActionBar: Like · Comment · (Views) · Save · Share, spread evenly, 19px. */}
        <div className={cn(styles.actionBar, styles.actionBarSpread)}>
          <button
            type="button"
            className={cn(styles.action, styles.actionLike, liked && styles.actionLikeOn)}
            onClick={toggleLike}
            aria-pressed={liked}
            aria-label={`${likes} likes`}
          >
            <span className={styles.actionIcon}><Heart size={19} fill={liked ? 'currentColor' : 'none'} /></span>
            <span>{compactCount(likes)}</span>
          </button>
          <button type="button" className={cn(styles.action, styles.actionReply)} onClick={() => router.push(href)} aria-label={`${post.comments_count} comments`}>
            <span className={styles.actionIcon}><MessageCircle size={19} /></span>
            <span>{compactCount(post.comments_count)}</span>
          </button>
          {!!post.views_count && (
            <span className={styles.action} aria-label={`${post.views_count} views`}>
              <span className={styles.actionIcon}><Eye size={19} /></span>
              <span>{compactCount(post.views_count)}</span>
            </span>
          )}
          <button
            type="button"
            className={cn(styles.action, styles.actionSave, saved && styles.actionSaveOn)}
            onClick={toggleSave}
            aria-pressed={saved}
            aria-label={saved ? 'Remove from saved' : 'Save post'}
          >
            <span className={styles.actionIcon}><Bookmark size={19} fill={saved ? 'currentColor' : 'none'} /></span>
          </button>
          <button type="button" className={cn(styles.action, styles.actionShare)} onClick={copy} aria-label="Share post" title={copied ? 'Link copied' : 'Copy link'}>
            <span className={styles.actionIcon}>{copied ? <Check size={19} /> : <Send size={19} />}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
