'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { Bookmark, Check, Send, MessageCircle, ShoppingCart, Star, Tag } from 'lucide-react';
import { cn } from '@/lib/cn';
import { compactAge, discountPercent, type FeedProduct } from '@/lib/types/feed';
import { formatNaira } from '@/lib/types/business';
import { chatAboutProductAction, quickAddToCartAction, setSavedAction } from '@/app/app/home/actions';
import { Avatar } from './Avatar';
import { ContentMenu } from './ContentMenu';
import { useCardNavigation, useCopyLink } from './card-hooks';
import styles from './feed.module.css';

interface Props {
  product: FeedProduct;
  viewerId: string;
  viewerIsBuyer: boolean;
  onHide?: (id: string) => void;
  onBlockAuthor?: (authorId: string) => void;
}

export function ProductCard({ product, viewerId, viewerIsBuyer, onHide, onBlockAuthor }: Props) {
  const href = `/app/marketplace/product/${product.id}`;
  const onCardClick = useCardNavigation(href);
  const { copied, copy } = useCopyLink(href);
  const [saved, setSaved] = useState(false);
  const [cartState, setCartState] = useState<'idle' | 'adding' | 'added'>('idle');
  const [error, setError] = useState('');
  const [chatPending, startChat] = useTransition();
  const [, startTransition] = useTransition();

  const sellerUser = product.seller?.user;
  const shop = product.seller?.shop_name || sellerUser?.username || 'Seller';
  const isOwn = !!sellerUser?.id && sellerUser.id === viewerId;
  const image = [...(product.images ?? [])].sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || a.sort_order - b.sort_order)[0];
  const off = discountPercent(product.price, product.compare_at_price);
  const shopHref = product.seller?.id ? `/app/shops/${product.seller.id}` : undefined;

  const addToCart = () => {
    if (cartState === 'adding') return;
    setCartState('adding');
    setError('');
    startTransition(async () => {
      const res = await quickAddToCartAction(product.id);
      if (res.ok) setCartState('added');
      else {
        setCartState('idle');
        setError(res.error ?? 'Could not add to cart.');
      }
    });
  };

  const chat = () => {
    if (!sellerUser?.id) return;
    setError('');
    startChat(async () => {
      const res = await chatAboutProductAction(sellerUser.id, product.id);
      if (res?.error) setError(res.error);
    });
  };

  const toggleSave = () => {
    const next = !saved;
    setSaved(next);
    startTransition(async () => {
      const { ok } = await setSavedAction('product', product.id, next);
      if (!ok) setSaved(!next);
    });
  };

  return (
    <article className={styles.card} onClick={onCardClick} aria-label={`${product.name} from ${shop}`}>
      {shopHref ? (
        <Link href={shopHref} className={styles.cardAvatar} aria-label={`Visit ${shop}`}>
          <Avatar src={sellerUser?.profile_picture} name={shop} size={40} />
        </Link>
      ) : (
        <Avatar src={sellerUser?.profile_picture} name={shop} size={40} className={styles.cardAvatar} />
      )}

      <div className={styles.cardBody}>
        <header className={styles.cardHead}>
          <Link href={shopHref ?? href} className={styles.cardNameLink}>
            <span className={styles.cardName}>{shop}</span>
            {sellerUser?.username && <span className={styles.cardHandle}>@{sellerUser.username}</span>}
          </Link>
          <span className={styles.dot}>·</span>
          <Link href={href} className={styles.cardTime} suppressHydrationWarning>
            {compactAge(product.created_at)}
          </Link>
          {product.seller?.is_followed && <span className={styles.followingTag}>Following</span>}
          <ContentMenu
            target={{
              type: 'product',
              id: product.id,
              path: href,
              authorId: sellerUser?.id,
              authorName: sellerUser?.username ?? shop,
              isOwn,
              profileHref: sellerUser?.id ? `/app/u/${encodeURIComponent(sellerUser.id)}` : undefined,
              shopHref,
            }}
            onReported={() => onHide?.(product.id)}
            onBlocked={onBlockAuthor}
          />
        </header>

        <Link href={href} className={styles.productTitle}>
          <Tag size={16} className={styles.productTitleIcon} />
          <span>{product.name}</span>
        </Link>

        <Link href={href} className={styles.productMedia} aria-label={`View ${product.name}`}>
          {image?.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image.url} alt={image.alt_text ?? product.name} loading="lazy" />
          ) : (
            <span className={styles.productNoImage}>No image</span>
          )}
          <span className={styles.priceRow}>
            <span className={styles.pricePill}>{formatNaira(product.price)}</span>
            {off !== null && <span className={styles.offPill}>{off}% off</span>}
          </span>
        </Link>

        {(product.rating > 0 || product.reviews_count > 0) && (
          <p className={styles.rating}>
            <Star size={13} fill="currentColor" /> {product.rating.toFixed(1)}
            {product.reviews_count > 0 && <span> · {product.reviews_count} reviews</span>}
          </p>
        )}

        {/* Mobile parity: nothing to act on for your own listing, and only a
            buyer account can shop. */}
        {viewerIsBuyer && !isOwn && (
          <div className={styles.productCtas}>
            <button type="button" className={cn(styles.ctaPrimary, cartState === 'added' && styles.ctaDone)} onClick={addToCart} disabled={cartState === 'adding'}>
              {cartState === 'added' ? <Check size={16} /> : <ShoppingCart size={16} />}
              {cartState === 'adding' ? 'Adding…' : cartState === 'added' ? 'In cart' : 'Add to cart'}
            </button>
            <button type="button" className={styles.ctaSecondary} onClick={chat} disabled={chatPending}>
              <MessageCircle size={16} /> {chatPending ? 'Opening…' : 'Chat seller'}
            </button>
          </div>
        )}
        {error && <p className={styles.cardError}>{error}</p>}

        <div className={styles.actionBar}>
          <span className={styles.actionSpacer} />
          <button
            type="button"
            className={cn(styles.action, styles.actionSave, saved && styles.actionSaveOn)}
            onClick={toggleSave}
            aria-pressed={saved}
            aria-label={saved ? 'Remove from saved' : 'Save'}
            title={saved ? 'Saved' : 'Save'}
          >
            <span className={styles.actionIcon}><Bookmark size={18} fill={saved ? 'currentColor' : 'none'} /></span>
          </button>
          <button type="button" className={cn(styles.action, styles.actionShare)} onClick={copy} aria-label="Copy link" title={copied ? 'Link copied' : 'Copy link'}>
            <span className={styles.actionIcon}>{copied ? <Check size={18} /> : <Send size={18} />}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
