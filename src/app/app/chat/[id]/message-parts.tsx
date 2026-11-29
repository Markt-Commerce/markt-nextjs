'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import {
  Check,
  DollarSign,
  Eye,
  Flame,
  Hand,
  Heart,
  ImageOff,
  Percent,
  Rocket,
  ShoppingCart,
  Smile,
  SmilePlus,
  Star,
  Tag,
  ThumbsDown,
  ThumbsUp,
  X,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatNaira } from '@/lib/types/business';
import { COMMON_REACTIONS, type ChatMessage, type ReactionSummary } from '@/lib/types/chat';
import { Modal } from '@/components/ui/Modal';
import { ContentMenu } from '@/components/feed/ContentMenu';
import { quickAddToCartAction } from '@/app/app/home/actions';
import styles from './chat.module.css';

// --- helpers ------------------------------------------------------------------

const PRODUCT_ID = /PRD_[\w]+/;

/** The product a message is about, in any of the three shapes the app sends. */
export function productIdOf(m: ChatMessage): string | null {
  if (m.message_data?.product_id) return String(m.message_data.product_id);
  if (m.message_data?.product?.id) return m.message_data.product.id;
  const inContent = (m.content || '').match(PRODUCT_ID)?.[0];
  if (inContent && (m.message_type === 'product' || /^PRD_[\w]+$/.test(m.content.trim()) || m.content.includes('Sharing product'))) return inContent;
  return null;
}

export function productNameOf(m: ChatMessage): string | null {
  return m.message_data?.product?.name ?? m.message_data?.product_name ?? null;
}

/** A product message's own words, without the id or boilerplate (mobile productMessageCaption). */
function productCaption(content: string | undefined, productId?: string | null) {
  const text = (content ?? '').trim();
  if (!text || text === productId || /^PRD_[\w]+$/.test(text) || text === 'Sharing product') return null;
  return text;
}

/** The seller's note from a discount message body (older messages only carry it there). */
function discountNoteFromContent(content?: string | null) {
  const parts = (content ?? '').split('\n\n').map((p) => p.trim()).filter(Boolean);
  return parts.slice(1).find((p) => !p.startsWith('⏰')) ?? null;
}

function mediaUrl(m: ChatMessage, kind: 'image' | 'video') {
  const d = m.message_data ?? {};
  const raw = (kind === 'image' ? (d.url ?? d.image_url) : (d.url ?? d.video_url)) ?? m.content;
  return typeof raw === 'string' && /^(https?:|blob:|data:)/.test(raw) ? raw : null;
}

const REACTION_ICONS: Record<string, LucideIcon> = {
  THUMBS_UP: ThumbsUp,
  THUMBS_DOWN: ThumbsDown,
  HEART: Heart,
  FIRE: Flame,
  STAR: Star,
  MONEY: DollarSign,
  SHOPPING: ShoppingCart,
  CHECK: Check,
  EYES: Eye,
  CLAP: Hand,
  ROCKET: Rocket,
  SMILE: Smile,
};
const reactionIcon = (t: string) => REACTION_ICONS[t] ?? Smile;
const REACTION_LABEL: Record<string, string> = { HEART: 'Love', THUMBS_UP: 'Like', FIRE: 'Fire', STAR: 'Star', CLAP: 'Clap', ROCKET: 'Rocket' };

// --- bodies ------------------------------------------------------------------

export interface BubbleShape {
  mine: boolean;
  className: string;
}

/** One message, rendered by type exactly as mobile's MessageRow does. */
export function MessageBody({
  message: m,
  shape,
  isBuyer,
  discountStatus,
  onOpenImage,
  onRespondDiscount,
  discountBusy,
  onRespondOffer,
  offerBusy,
}: {
  message: ChatMessage;
  shape: BubbleShape;
  isBuyer: boolean;
  discountStatus: string | null;
  onOpenImage: (url: string) => void;
  onRespondDiscount: (id: number, r: 'accepted' | 'rejected') => void;
  discountBusy: boolean;
  onRespondOffer: (id: number, r: 'accept' | 'reject') => void;
  offerBusy: boolean;
}) {
  const bubble = cn(styles.bubble, shape.mine ? styles.bubbleMine : styles.bubbleTheirs, shape.className);

  if (m.message_type === 'text') {
    const req = m.message_data?.request;
    if (m.message_data?.request_id && (req || m.content.includes('Sharing request'))) {
      return (
        <Link href={`/app/requests/${m.message_data.request_id}`} className={cn(bubble, styles.cardBubble)}>
          <span className={styles.cardKicker}>Buyer request</span>
          <strong className={styles.cardTitle}>{req?.title || m.content.replace(/^Sharing request:\s*/i, '')}</strong>
          {req?.description && <span className={styles.cardText}>{req.description}</span>}
          {req?.budget != null && <span className={styles.cardStrong}>Budget: {formatNaira(Number(req.budget))}</span>}
        </Link>
      );
    }
    const pid = productIdOf(m);
    if (pid) return <ChatProductCard productId={pid} embedded={null} showAddToCart={isBuyer} />;
    return <div className={bubble}>{m.content}</div>;
  }

  if (m.message_type === 'image') {
    const url = mediaUrl(m, 'image');
    if (!url) return <MediaUnavailable label="Image unavailable" />;
    return (
      <button type="button" className={styles.mediaBtn} onClick={() => onOpenImage(url)} aria-label="Open photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="Photo" className={styles.media} loading="lazy" />
      </button>
    );
  }

  if (m.message_type === 'video') {
    const url = mediaUrl(m, 'video');
    if (!url) return <MediaUnavailable label="Video unavailable" />;
    return <video src={url} controls preload="metadata" playsInline className={styles.media} />;
  }

  if (m.message_type === 'product') {
    const pid = productIdOf(m);
    const embedded = m.message_data?.product ?? null;
    if (!pid && !embedded?.id) return <div className={styles.gone}>Product no longer available</div>;
    const caption = productCaption(m.content, pid);
    return (
      <div className={styles.productStack}>
        {caption && <div className={bubble}>{caption}</div>}
        <ChatProductCard productId={pid ?? embedded!.id} embedded={embedded} showAddToCart={isBuyer} />
      </div>
    );
  }

  if (m.message_type === 'discount') {
    return (
      <DiscountCard
        message={m}
        liveStatus={discountStatus}
        canRespond={isBuyer}
        busy={discountBusy}
        onRespond={onRespondDiscount}
      />
    );
  }

  if (m.message_type === 'offer') {
    const amount = Number(m.offer?.price ?? m.offer?.offer_amount ?? m.message_data?.offer_amount ?? 0);
    const status = m.offer?.status;
    const note = m.offer?.message ?? (m.message_data?.offer_message as string | undefined);
    // Whoever the offer was made *to* answers it, once (markt_python#178).
    const canAnswer = !shape.mine && status === 'pending' && !!m.offer?.id;
    return (
      <div className={styles.offer}>
        <div className={styles.offerHead}>
          <span className={styles.cardKicker}>Price offer</span>
          <strong className={styles.offerAmount}>{formatNaira(amount)}</strong>
          {m.message_data?.product_name && <span className={styles.cardText}>for {String(m.message_data.product_name)}</span>}
          {note && <span className={styles.cardText}>{note}</span>}
        </div>
        {canAnswer ? (
          <div className={styles.discountActions}>
            <button type="button" className={styles.discountAccept} disabled={offerBusy} onClick={() => onRespondOffer(m.offer!.id!, 'accept')}>
              {offerBusy ? 'Working…' : 'Accept'}
            </button>
            <button type="button" className={styles.discountDecline} disabled={offerBusy} onClick={() => onRespondOffer(m.offer!.id!, 'reject')}>
              Decline
            </button>
          </div>
        ) : (
          status && <div className={styles.offerStatus}>{status === 'pending' ? 'Waiting for a reply' : status}</div>
        )}
      </div>
    );
  }

  if (m.message_type === 'offer_response') {
    const accepted = m.message_data?.response === 'accepted';
    return <div className={cn(styles.systemNote, accepted && styles.systemNoteGood)}>{accepted ? 'Offer accepted' : 'Offer declined'}{m.content && !/^Offer (accepted|rejected)$/.test(m.content) ? ` · “${m.content}”` : ''}</div>;
  }

  // Unknown types still say something rather than vanish.
  return <div className={bubble}>{m.content}</div>;
}

function MediaUnavailable({ label }: { label: string }) {
  return (
    <div className={styles.mediaGone}>
      <ImageOff size={18} /> {label}
    </div>
  );
}

/** Mobile chatProductDisplayComponent: 100×72 thumb, name, price, Add to Cart for buyers. */
export function ChatProductCard({
  productId,
  embedded,
  showAddToCart,
}: {
  productId: string;
  embedded: { id: string; name: string; price: number; image_url?: string | null } | null;
  showAddToCart: boolean;
}) {
  const [state, setState] = useState<'idle' | 'adding' | 'added' | 'error'>('idle');
  const [, start] = useTransition();
  const href = `/app/marketplace/product/${productId}`;
  return (
    <div className={styles.productCard}>
      <Link href={href} className={styles.productRow}>
        <span className={styles.productThumb}>
          {embedded?.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={embedded.image_url} alt="" />
          ) : (
            <Tag size={20} />
          )}
        </span>
        <span className={styles.productText}>
          <strong>{embedded?.name ?? 'View product'}</strong>
          {embedded?.price != null && <span>{formatNaira(embedded.price)}</span>}
        </span>
      </Link>
      {showAddToCart && (
        <button
          type="button"
          className={styles.productAdd}
          disabled={state === 'adding' || state === 'added'}
          onClick={() => {
            setState('adding');
            start(async () => setState((await quickAddToCartAction(productId)).ok ? 'added' : 'error'));
          }}
        >
          {state === 'added' ? <Check size={18} /> : <ShoppingCart size={18} />}
          {state === 'adding' ? 'Adding…' : state === 'added' ? 'Added to cart' : state === 'error' ? 'Try again' : 'Add to Cart'}
        </button>
      )}
    </div>
  );
}

function expiresIn(iso?: string | null): string | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  if (!Number.isFinite(ms)) return null;
  if (ms <= 0) return 'expired';
  const hours = Math.round(ms / 3_600_000);
  if (hours < 1) return 'expires soon';
  if (hours < 24) return `expires in ${hours} hour${hours === 1 ? '' : 's'}`;
  const days = Math.round(hours / 24);
  return `expires in ${days} day${days === 1 ? '' : 's'}`;
}

/** Mobile components/chat/DiscountMessageCard. */
function DiscountCard({
  message,
  liveStatus,
  canRespond: buyer,
  busy,
  onRespond,
}: {
  message: ChatMessage;
  liveStatus: string | null;
  canRespond: boolean;
  busy: boolean;
  onRespond: (id: number, r: 'accepted' | 'rejected') => void;
}) {
  const d = message.message_data ?? {};
  const live = (liveStatus ?? d.status ?? 'pending').toLowerCase();
  const value = Number(d.discount_value ?? 0);
  const headline = d.discount_type === 'percentage' ? `${value}% off` : `${formatNaira(value)} off`;
  const scope = d.product_id ? d.product_name || 'one item' : 'anything in this shop';
  const note = (d.discount_message || discountNoteFromContent(message.content) || '').trim();
  const expiry = expiresIn(d.expires_at);
  const dead = live === 'used' || live === 'rejected' || live === 'cancelled' || expiry === 'expired';
  const respond = buyer && !!d.discount_id && !dead && (live === 'pending' || live === 'active');
  const title =
    live === 'used'
      ? 'Discount used'
      : live === 'rejected'
        ? 'Discount declined'
        : live === 'cancelled'
          ? 'Discount withdrawn'
          : expiry === 'expired'
            ? 'Discount expired'
            : live === 'accepted'
              ? 'Discount accepted'
              : 'Discount offer';

  return (
    <div className={cn(styles.discount, dead && styles.discountDead)}>
      <div className={styles.discountBody}>
        <span className={styles.discountKicker}>
          <Tag size={14} /> {title}
        </span>
        <strong className={styles.discountHeadline}>{headline}</strong>
        <span className={styles.discountScope}>on {scope}</span>
        {d.minimum_order_amount ? <span className={styles.discountMeta}>Minimum order {formatNaira(Number(d.minimum_order_amount))}</span> : null}
        {note && <span className={styles.discountNote}>“{note}”</span>}
        {expiry && expiry !== 'expired' && !dead && <span className={styles.discountMeta}>{expiry}</span>}
        {live === 'accepted' && !dead && <span className={styles.discountScope}>Use it at checkout.</span>}
      </div>
      {respond && (
        <div className={styles.discountActions}>
          <button type="button" className={styles.discountAccept} disabled={busy} onClick={() => onRespond(Number(d.discount_id), 'accepted')}>
            {busy ? 'Working…' : 'Accept'}
          </button>
          <button type="button" className={styles.discountDecline} disabled={busy} onClick={() => onRespond(Number(d.discount_id), 'rejected')}>
            No thanks
          </button>
        </div>
      )}
    </div>
  );
}

// --- reactions ---------------------------------------------------------------

/**
 * The row under a message: reaction chips, the smiley that opens the picker,
 * and — for a seller, on a message about a product — "%" to offer a discount
 * on that product. The picker carries Report for someone else's message.
 */
export function ReactionBar({
  message,
  mine,
  reactions,
  onToggle,
  canOfferDiscount,
  onOfferDiscount,
  otherUserId,
  otherName,
}: {
  message: ChatMessage;
  mine: boolean;
  reactions: ReactionSummary[];
  onToggle: (type: string, add: boolean) => void;
  canOfferDiscount: boolean;
  onOfferDiscount: () => void;
  otherUserId?: string;
  otherName?: string;
}) {
  const [open, setOpen] = useState(false);
  if (message.id <= 0) return null;
  return (
    <div className={cn(styles.reactions, mine && styles.reactionsMine)}>
      {reactions.map((r) => {
        const Icon = reactionIcon(r.reaction_type);
        return (
          <button
            key={r.reaction_type}
            type="button"
            className={cn(styles.reactionChip, r.has_reacted && styles.reactionChipOn)}
            onClick={() => onToggle(r.reaction_type, !r.has_reacted)}
            aria-pressed={r.has_reacted}
            aria-label={`${REACTION_LABEL[r.reaction_type] ?? r.reaction_type} ${r.count}`}
          >
            <Icon size={12} />
            {(r.count > 1 || r.has_reacted) && <span>{r.count}</span>}
          </button>
        );
      })}
      <button type="button" className={styles.reactionTool} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="React">
        <SmilePlus size={14} />
      </button>
      {canOfferDiscount && (
        <button type="button" className={styles.reactionTool} onClick={onOfferDiscount} aria-label="Offer a discount on this product" title="Offer a discount">
          <Percent size={14} />
        </button>
      )}
      {open && (
        <div className={styles.picker} role="group" aria-label="Pick a reaction">
          {COMMON_REACTIONS.map((t) => {
            const Icon = reactionIcon(t);
            const active = reactions.some((r) => r.reaction_type === t && r.has_reacted);
            return (
              <button
                key={t}
                type="button"
                className={cn(styles.pickerBtn, active && styles.pickerBtnOn)}
                onClick={() => {
                  onToggle(t, !active);
                  setOpen(false);
                }}
                aria-label={REACTION_LABEL[t]}
                aria-pressed={active}
              >
                <Icon size={16} />
              </button>
            );
          })}
          {!mine && otherUserId && (
            <span className={styles.pickerReport}>
              <ContentMenu
                target={{ type: 'chat_message', id: String(message.id), path: `/app/chat/${message.room_id}`, authorId: otherUserId, authorName: otherName, isOwn: false }}
              />
            </span>
          )}
          <button type="button" className={styles.pickerClose} onClick={() => setOpen(false)} aria-label="Close reactions">
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

/** Full-screen photo viewer (mobile MediaViewerModal). */
export function ImageViewer({ url, onClose }: { url: string | null; onClose: () => void }) {
  return (
    <Modal open={!!url} onClose={onClose} label="Photo">
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className={styles.viewerImg} />
      )}
    </Modal>
  );
}
