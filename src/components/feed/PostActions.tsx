'use client';

import { useState, useTransition } from 'react';
import { Bookmark, Check, Heart, Send, MessageCircle } from 'lucide-react';
import { cn } from '@/lib/cn';
import { compactCount } from '@/lib/types/feed';
import { likePostAction, setSavedAction } from '@/app/app/home/actions';
import { useCopyLink } from './card-hooks';
import styles from './feed.module.css';

/** The post page's stats line + action bar (X's detail layout). */
export function PostActions({
  postId,
  likes: initialLikes,
  liked: initialLiked,
  saved: initialSaved,
  comments,
}: {
  postId: string;
  likes: number;
  liked: boolean;
  saved: boolean;
  comments: number;
}) {
  const [liked, setLiked] = useState(initialLiked);
  const [likes, setLikes] = useState(initialLikes);
  const [saved, setSaved] = useState(initialSaved);
  const [, start] = useTransition();
  const { copied, copy } = useCopyLink(`/app/community/post/${postId}`);

  const like = () => {
    const next = !liked;
    setLiked(next);
    setLikes((c) => Math.max(0, c + (next ? 1 : -1)));
    start(async () => {
      if (!(await likePostAction(postId)).ok) {
        setLiked(!next);
        setLikes((c) => Math.max(0, c + (next ? -1 : 1)));
      }
    });
  };
  const save = () => {
    const next = !saved;
    setSaved(next);
    start(async () => {
      if (!(await setSavedAction('post', postId, next)).ok) setSaved(!next);
    });
  };

  return (
    <>
      {(likes > 0 || comments > 0) && (
        <p className={styles.detailStats}>
          {comments > 0 && (
            <span>
              <strong>{compactCount(comments)}</strong> {comments === 1 ? 'Comment' : 'Comments'}
            </span>
          )}
          {likes > 0 && (
            <span>
              <strong>{compactCount(likes)}</strong> {likes === 1 ? 'Like' : 'Likes'}
            </span>
          )}
        </p>
      )}
      <div className={cn(styles.actionBar, styles.detailBar)}>
        <a href="#reply" className={cn(styles.action, styles.actionReply)} aria-label="Reply">
          <span className={styles.actionIcon}><MessageCircle size={21} /></span>
        </a>
        <button type="button" className={cn(styles.action, styles.actionLike, liked && styles.actionLikeOn)} onClick={like} aria-pressed={liked} aria-label={liked ? 'Unlike' : 'Like'}>
          <span className={styles.actionIcon}><Heart size={21} fill={liked ? 'currentColor' : 'none'} /></span>
        </button>
        <button type="button" className={cn(styles.action, styles.actionSave, saved && styles.actionSaveOn)} onClick={save} aria-pressed={saved} aria-label={saved ? 'Remove from saved' : 'Save'}>
          <span className={styles.actionIcon}><Bookmark size={21} fill={saved ? 'currentColor' : 'none'} /></span>
        </button>
        <button type="button" className={cn(styles.action, styles.actionShare)} onClick={copy} aria-label="Copy link" title={copied ? 'Link copied' : 'Copy link'}>
          <span className={styles.actionIcon}>{copied ? <Check size={21} /> : <Send size={21} />}</span>
        </button>
      </div>
    </>
  );
}
