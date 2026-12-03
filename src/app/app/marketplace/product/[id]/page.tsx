import Link from 'next/link';
import { PackageX, ShoppingBag, Star } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { getForwardedCookie, requireSession } from '@/lib/api/session';
import { getProduct, getProductReviews, getRecommendedProducts } from '@/lib/api/products';
import { safeFetch } from '@/lib/api/safe';
import { formatNaira } from '@/lib/types/business';
import { discountPercent, hasDiscount, isOutOfStock, primaryImageUrl } from '@/lib/types/product';
import { Avatar } from '@/components/feed/Avatar';
import { ContentMenu } from '@/components/feed/ContentMenu';
import { ProductGrid } from '@/components/feed/ProductGrid';
import { EmptyState, MButton, ScreenHeader, VerifiedBadge } from '@/components/m';
import { Screen } from '@/components/m/Screen';
import { Gallery, ProductActions, Description } from './product-client';
import { ReviewForm } from './review-form';
import styles from './product.module.css';

/** Mobile app/productDetails/[id].tsx. */
export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cookie = await getForwardedCookie();
  const user = await requireSession();

  const [product, reviews, recommended] = await Promise.all([
    safeFetch(() => getProduct(id, cookie), null),
    safeFetch(() => getProductReviews(id, { perPage: 10 }, cookie), { items: [], pagination: { page: 1, per_page: 10, total_items: 0, total_pages: 0 } }),
    safeFetch(() => getRecommendedProducts({ perPage: 7 }, cookie), []),
    apiFetch(`/products/${encodeURIComponent(id)}/view`, { method: 'POST', cookie }).catch(() => undefined),
  ]);

  if (!product) {
    return (
      <Screen label="Product">
        <ScreenHeader title="Product" back="/app/marketplace" />
        <EmptyState icon={PackageX} title="Product not available" body="It may have sold out or been removed." action={<MButton href="/app/marketplace">Browse products</MButton>} />
      </Screen>
    );
  }

  const isBuyer = user.current_role === 'buyer';
  const sellerUserId = product.seller_user?.id;
  const isOwn = !!sellerUserId && sellerUserId === user.id;
  const images = [...(product.images ?? [])]
    .sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((i) => i.media?.original_url ?? i.media?.thumbnail_url)
    .filter((u): u is string => !!u);
  const related = recommended.filter((p) => p.id !== product.id).slice(0, 6);
  const shop = product.seller;
  const out = isOutOfStock(product);

  return (
    <Screen label={product.name}>
      <ScreenHeader
        title=""
        back="/app/marketplace"
        right={
          <div className={styles.headerActions}>
            {isBuyer && (
              <Link href="/app/orders" className={styles.headerBtn} aria-label="Cart">
                <ShoppingBag size={24} />
              </Link>
            )}
            <ContentMenu
              target={{
                type: 'product',
                id: product.id,
                path: `/app/marketplace/product/${product.id}`,
                authorId: sellerUserId,
                authorName: product.seller_user?.username ?? shop?.shop_name,
                isOwn,
                shopHref: shop ? `/app/shops/${shop.id}` : undefined,
              }}
            />
          </div>
        }
      />

      <Gallery images={images} name={product.name} />

      <ProductActions productId={product.id} sellerUserId={sellerUserId} isBuyer={isBuyer} isOwn={isOwn} stock={product.stock}>
      <div className={styles.info}>
        <h1>{product.name}</h1>
        {shop && <p className={styles.shopLine}>{shop.shop_name}</p>}
        <div className={styles.price}>
          <strong>{formatNaira(product.price)}</strong>
          {hasDiscount(product) && (
            <>
              <s>{formatNaira(product.compare_at_price!)}</s>
              <span className={styles.off}>{discountPercent(product)}% off</span>
            </>
          )}
        </div>
        <p className={out ? styles.stockOut : product.stock <= 5 ? styles.stockLow : styles.stockOk}>
          {out ? 'Out of stock' : product.stock <= 5 ? `Only ${product.stock} left` : 'In stock'}
        </p>
      </div>
      </ProductActions>

      {product.description && <Description text={product.description} />}

      {shop && (
        <section className={styles.seller}>
          <h2>Seller Information</h2>
          <div className={styles.sellerRow}>
            <Avatar src={shop.profile_picture_url} name={shop.shop_name} size={64} className={styles.sellerAvatar} />
            <div>
              <p className={styles.sellerName}>
                {shop.shop_name} {shop.verification_status === 'verified' && <VerifiedBadge compact />}
              </p>
              <p className={styles.stars} aria-label={`Rated ${(shop.average_rating ?? 0).toFixed(1)} out of 5`}>
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} size={14} fill={i < Math.round(shop.average_rating ?? 0) ? 'currentColor' : 'none'} />
                ))}
              </p>
              {typeof shop.total_products === 'number' && <p className={styles.sellerMeta}>{shop.total_products} products</p>}
            </div>
          </div>

          <div className={styles.reviews}>
            <h3>
              Reviews <span>{product.review_count > 0 ? `· ★ ${product.average_rating.toFixed(1)} (${product.review_count})` : ''}</span>
            </h3>
            {isBuyer && !isOwn && <ReviewForm productId={product.id} />}
            {reviews.items.length === 0 ? (
              <p className={styles.noReviews}>No reviews yet.</p>
            ) : (
              <ul className={styles.reviewList}>
                {reviews.items.map((r) => (
                  <li key={r.id}>
                    <div className={styles.reviewHead}>
                      <Avatar src={r.user?.profile_picture_url} name={r.user?.username} size={32} />
                      <strong>{r.user?.username ?? 'Buyer'}</strong>
                      {r.is_verified && <VerifiedBadge kind="purchase" />}
                    </div>
                    <p className={styles.stars}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} size={12} fill={i < r.rating ? 'currentColor' : 'none'} />
                      ))}
                    </p>
                    {r.title && <p className={styles.reviewTitle}>{r.title}</p>}
                    <p className={styles.reviewBody}>{r.content}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className={styles.viewShop}>
            <MButton href={`/app/shops/${shop.id}`}>View Shop</MButton>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <>
          <div className={styles.band} />
          <h2 className={styles.relatedTitle}>You might also like</h2>
          <ProductGrid
            showActions={isBuyer}
            products={related.map((p) => ({ id: p.id, name: p.name, price: p.price, compare_at_price: p.compare_at_price, image: primaryImageUrl(p), sellerUserId: p.seller_user?.id }))}
          />
        </>
      )}
      <div style={{ height: '2rem' }} />
    </Screen>
  );
}
