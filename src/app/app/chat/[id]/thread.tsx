'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { ChatMessage, ChatMessageList } from '@/lib/types/chat';
import { Avatar } from '@/components/feed/Avatar';
import { markReadAction, sendMessageAction } from './actions';
import styles from './chat.module.css';

async function fetchMessages(roomId: number): Promise<ChatMessageList> {
  const res = await fetch(`/api/chat/rooms/${roomId}/messages`, { cache: 'no-store' });
  if (!res.ok) return { messages: [] };
  return res.json();
}

function toDate(iso: string) {
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`);
}

/** Today: a bare clock time; older: date + time (mobile formatTime). */
function timeLabel(iso: string) {
  const d = toDate(iso);
  const t = d.toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? t : `${d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}, ${t}`;
}

/** Same sender within the same minute reads as one group (mobile sameMinute). */
function sameGroup(a?: ChatMessage, b?: ChatMessage) {
  if (!a || !b || a.sender_id !== b.sender_id) return false;
  return Math.floor(toDate(a.created_at).getTime() / 60_000) === Math.floor(toDate(b.created_at).getTime() / 60_000);
}

export function Thread({
  roomId,
  currentUserId,
  otherAvatar,
  otherName,
  initialMessages,
}: {
  roomId: number;
  currentUserId: string;
  otherAvatar: string | null;
  otherName: string;
  initialMessages: ChatMessage[];
}) {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ['chat-messages', roomId],
    queryFn: () => fetchMessages(roomId),
    initialData: { messages: initialMessages },
    refetchInterval: 2000,
  });
  const [optimistic, setOptimistic] = useState<ChatMessage[]>([]);
  const messages = [...data.messages, ...optimistic.filter((o) => !data.messages.some((m) => m.content === o.content && m.sender_id === o.sender_id && m.id > 0 && Math.abs(toDate(m.created_at).getTime() - toDate(o.created_at).getTime()) < 60_000))];
  const [content, setContent] = useState('');
  const [, startTransition] = useTransition();
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  useEffect(() => {
    markReadAction(roomId);
  }, [roomId]);

  const send = () => {
    const text = content.trim();
    if (!text) return;
    setContent('');
    setError('');
    if (inputRef.current) inputRef.current.style.height = '';
    const temp: ChatMessage = {
      id: -Date.now(),
      room_id: roomId,
      sender_id: currentUserId,
      sender: { id: currentUserId, username: '', is_seller: false },
      content: text,
      message_type: 'text',
      is_read: false,
      created_at: new Date().toISOString(),
    };
    setOptimistic((o) => [...o, temp]);
    startTransition(async () => {
      const result = await sendMessageAction(roomId, text);
      if (result.error) {
        setError(result.error);
        setOptimistic((o) => o.filter((m) => m.id !== temp.id));
        setContent(text);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ['chat-messages', roomId] });
      setOptimistic((o) => o.filter((m) => m.id !== temp.id));
    });
  };

  return (
    <>
      <div className={styles.messages}>
        {messages.length === 0 && (
          <div className={styles.empty}>
            <strong>Say hello to {otherName || 'them'}</strong>
            <span>Ask about price, delivery or anything else.</span>
          </div>
        )}
        {messages.map((m, i) => {
          const mine = m.sender_id === currentUserId;
          const prev = messages[i - 1];
          const next = messages[i + 1];
          const continuesPrev = sameGroup(prev, m);
          const continuesNext = sameGroup(m, next);
          return (
            <div key={m.id} className={cn(styles.row, mine && styles.rowMine, !continuesPrev && styles.rowGap)}>
              {!mine && <span className={styles.rowAvatar}>{!continuesNext ? <Avatar src={otherAvatar} name={otherName} size={30} /> : null}</span>}
              <div className={cn(styles.stack, mine && styles.stackMine)}>
                <div
                  className={cn(
                    styles.bubble,
                    mine ? styles.bubbleMine : styles.bubbleTheirs,
                    continuesPrev && (mine ? styles.joinTopMine : styles.joinTopTheirs),
                    continuesNext ? (mine ? styles.joinBottomMine : styles.joinBottomTheirs) : mine ? styles.tailMine : styles.tailTheirs,
                    m.id < 0 && styles.sending
                  )}
                >
                  {m.content}
                </div>
                {!continuesNext && <span className={styles.time}>{m.id < 0 ? 'Sending…' : timeLabel(m.created_at)}</span>}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {error && <p className={styles.error}>{error}</p>}
      <form
        className={styles.composer}
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <div className={styles.inputWrap}>
          <textarea
            ref={inputRef}
            rows={1}
            placeholder="Type a message…"
            value={content}
            aria-label="Message"
            onChange={(e) => {
              setContent(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
          />
        </div>
        <button type="submit" className={styles.send} disabled={!content.trim()} aria-label="Send message">
          <Send size={20} />
        </button>
      </form>
    </>
  );
}
