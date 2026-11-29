'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { ChatMessage, ChatMessageList, ReactionSummary, RoomDiscount } from '@/lib/types/chat';
import { Avatar } from '@/components/feed/Avatar';
import { markReadAction, reactAction, respondDiscountAction, respondOfferAction, sendMessageAction } from './actions';
import { AttachMenu, type DiscountTarget } from './attach-menu';
import { ImageViewer, MessageBody, ReactionBar, productIdOf, productNameOf } from './message-parts';
import styles from './chat.module.css';

type Polled = ChatMessageList & { discounts?: RoomDiscount[] };

async function fetchMessages(roomId: number): Promise<Polled> {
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

/** Cards (product, discount, offer, media) never merge into a bubble run. */
const isCard = (m?: ChatMessage) => !!m && m.message_type !== 'text';

/** Same sender within the same minute reads as one group (mobile sameMinute). */
function sameGroup(a?: ChatMessage, b?: ChatMessage) {
  if (!a || !b || a.sender_id !== b.sender_id || isCard(a) || isCard(b)) return false;
  return Math.floor(toDate(a.created_at).getTime() / 60_000) === Math.floor(toDate(b.created_at).getTime() / 60_000);
}

export function Thread({
  roomId,
  currentUserId,
  role,
  otherUserId,
  otherAvatar,
  otherName,
  initialMessages,
  initialReactions,
  initialDiscounts,
}: {
  roomId: number;
  currentUserId: string;
  role: string;
  otherUserId?: string;
  otherAvatar: string | null;
  otherName: string;
  initialMessages: ChatMessage[];
  initialReactions: Record<number, ReactionSummary[]>;
  initialDiscounts: RoomDiscount[];
}) {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ['chat-messages', roomId],
    queryFn: () => fetchMessages(roomId),
    initialData: { messages: initialMessages, discounts: initialDiscounts } as Polled,
    refetchInterval: 2000,
  });
  const [optimistic, setOptimistic] = useState<ChatMessage[]>([]);
  const messages = [
    ...data.messages,
    ...optimistic.filter(
      (o) => !data.messages.some((m) => m.content === o.content && m.sender_id === o.sender_id && Math.abs(toDate(m.created_at).getTime() - toDate(o.created_at).getTime()) < 60_000)
    ),
  ];
  const discountStatus = new Map((data.discounts ?? initialDiscounts).map((d) => [d.id, d.status]));
  // Reactions come with each polled message once the server sends them
  // (markt_python#178); until then, the set loaded with the page. A local
  // override covers the moment between tapping and the next poll.
  const [overrides, setOverrides] = useState<Record<number, ReactionSummary[]>>({});
  const reactionsOf = (m: ChatMessage): ReactionSummary[] =>
    overrides[m.id] ?? (Array.isArray(m.message_data?.reactions) ? m.message_data!.reactions! : (initialReactions[m.id] ?? []));
  const [busyOffer, setBusyOffer] = useState<number | null>(null);
  const [viewer, setViewer] = useState<string | null>(null);
  const [discountFor, setDiscountFor] = useState<DiscountTarget | null>(null);
  const [busyDiscount, setBusyDiscount] = useState<number | null>(null);
  const [content, setContent] = useState('');
  const [, startTransition] = useTransition();
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const isBuyer = role === 'buyer';
  const isSeller = role === 'seller';
  const offersSent = messages.filter((m) => m.message_type === 'discount' && m.sender_id === currentUserId).length;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  useEffect(() => {
    markReadAction(roomId);
  }, [roomId]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['chat-messages', roomId] });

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
      await refresh();
      setOptimistic((o) => o.filter((m) => m.id !== temp.id));
    });
  };

  /** Optimistic, then the server; rolled back if it refuses (mobile applyReactionAdded/Removed). */
  const toggleReaction = (m: ChatMessage, type: string, add: boolean) => {
    const before = reactionsOf(m);
    const apply = (list: ReactionSummary[], on: boolean) => {
      const found = list.find((r) => r.reaction_type === type);
      if (on) {
        return found
          ? list.map((r) => (r.reaction_type === type ? { ...r, count: r.has_reacted ? r.count : r.count + 1, has_reacted: true } : r))
          : [...list, { reaction_type: type, count: 1, has_reacted: true }];
      }
      return list.map((r) => (r.reaction_type === type ? { ...r, count: Math.max(0, r.count - (r.has_reacted ? 1 : 0)), has_reacted: false } : r)).filter((r) => r.count > 0);
    };
    setOverrides((all) => ({ ...all, [m.id]: apply(before, add) }));
    startTransition(async () => {
      const ok = (await reactAction(m.id, type, add)).ok;
      if (!ok) {
        setOverrides((all) => ({ ...all, [m.id]: before }));
        return;
      }
      await refresh();
      // Once the poll carries reactions it is the truth and the override can
      // go; an older server doesn't send them, so the override stays.
      const fresh = queryClient.getQueryData<Polled>(['chat-messages', roomId])?.messages.find((x) => x.id === m.id);
      if (Array.isArray(fresh?.message_data?.reactions)) {
        setOverrides((all) => {
          const next = { ...all };
          delete next[m.id];
          return next;
        });
      }
    });
  };

  const respondOffer = (id: number, r: 'accept' | 'reject') => {
    setBusyOffer(id);
    startTransition(async () => {
      const res = await respondOfferAction(id, r);
      if (res.error) setError(res.error);
      await refresh();
      setBusyOffer(null);
    });
  };

  const respondDiscount = (id: number, r: 'accepted' | 'rejected') => {
    setBusyDiscount(id);
    startTransition(async () => {
      const res = await respondDiscountAction(id, r);
      if (res.error) setError(res.error);
      await refresh();
      setBusyDiscount(null);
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
          const continuesPrev = sameGroup(messages[i - 1], m);
          const continuesNext = sameGroup(m, messages[i + 1]);
          const shapeClass = cn(
            continuesPrev && (mine ? styles.joinTopMine : styles.joinTopTheirs),
            continuesNext ? (mine ? styles.joinBottomMine : styles.joinBottomTheirs) : mine ? styles.tailMine : styles.tailTheirs,
            m.id < 0 && styles.sending
          );
          const pid = productIdOf(m);
          return (
            <div key={m.id} className={cn(styles.row, mine && styles.rowMine, !continuesPrev && styles.rowGap)}>
              {!mine && <span className={styles.rowAvatar}>{!continuesNext ? <Avatar src={otherAvatar} name={otherName} size={30} /> : null}</span>}
              <div className={cn(styles.stack, mine && styles.stackMine)}>
                <MessageBody
                  message={m}
                  shape={{ mine, className: shapeClass }}
                  isBuyer={isBuyer}
                  discountStatus={m.message_data?.discount_id ? (discountStatus.get(Number(m.message_data.discount_id)) ?? null) : null}
                  onOpenImage={setViewer}
                  onRespondDiscount={respondDiscount}
                  discountBusy={busyDiscount === Number(m.message_data?.discount_id)}
                  onRespondOffer={respondOffer}
                  offerBusy={busyOffer === m.offer?.id}
                />
                {!continuesNext && <span className={styles.time}>{m.id < 0 ? 'Sending…' : timeLabel(m.created_at)}</span>}
                <ReactionBar
                  message={m}
                  mine={mine}
                  reactions={reactionsOf(m)}
                  onToggle={(type, add) => toggleReaction(m, type, add)}
                  canOfferDiscount={isSeller && !!pid}
                  onOfferDiscount={() => setDiscountFor({ productId: pid ?? undefined, productName: productNameOf(m) })}
                  otherUserId={otherUserId}
                  otherName={otherName}
                />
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
          <AttachMenu
            roomId={roomId}
            role={role}
            onSent={refresh}
            discountFor={discountFor}
            onDiscountClosed={() => setDiscountFor(null)}
            offersCount={offersSent}
          />
        </div>
        <button type="submit" className={styles.send} disabled={!content.trim()} aria-label="Send message">
          <Send size={20} />
        </button>
      </form>

      <ImageViewer url={viewer} onClose={() => setViewer(null)} />
    </>
  );
}
