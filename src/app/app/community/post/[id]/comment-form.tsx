'use client';

import { useActionState, useState } from 'react';
import { Avatar } from '@/components/feed/Avatar';
import { addCommentAction, type CommentFormState } from '../../actions';
import styles from '@/components/feed/feed.module.css';

const initialState: CommentFormState = {};

/** X-style reply box under the post. */
export function CommentForm({ postId, avatarUrl, name, replyingTo }: { postId: string; avatarUrl?: string; name: string; replyingTo: string }) {
  const [state, formAction, pending] = useActionState(addCommentAction.bind(null, postId), initialState);
  const [text, setText] = useState('');

  return (
    <form
      id="reply"
      className={styles.reply}
      action={(fd) => {
        formAction(fd);
        setText('');
      }}
    >
      <Avatar src={avatarUrl} name={name} size={40} />
      <div className={styles.replyMain}>
        <p className={styles.replyTo}>
          Replying to <span>@{replyingTo}</span>
        </p>
        <textarea
          name="content"
          className={styles.replyInput}
          placeholder="Post your reply"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = `${e.target.scrollHeight}px`;
          }}
          rows={1}
          maxLength={1000}
          required
          aria-label="Reply"
        />
        {state.error && <p className={styles.cardError}>{state.error}</p>}
      </div>
      <button type="submit" className={styles.replyBtn} disabled={pending || !text.trim()}>
        {pending ? 'Replying…' : 'Reply'}
      </button>
    </form>
  );
}
