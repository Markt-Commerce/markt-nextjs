import { cn } from '@/lib/cn';

/**
 * The Markt logo, cut from the mobile app icon (markt_mobile/assets/icon.png)
 * as alpha masks and filled with `--brand`, so it follows the theme.
 *
 * - `lockup`: shield above the "Markt" wordmark (the app icon's layout)
 * - `horizontal`: shield beside the wordmark — for bars and the wide rail
 * - `wordmark`: "Markt" only
 * - `mark`: the shield only (favicon-sized spots)
 *
 * Size with `height` (className or style); width follows the aspect ratio.
 */
const MASKS = {
  lockup: { src: '/markt-logo.png', ratio: '649 / 479' },
  wordmark: { src: '/markt-wordmark.png', ratio: '649 / 196' },
  mark: { src: '/markt-mark.png', ratio: '248 / 281' },
} as const;

type Variant = keyof typeof MASKS | 'horizontal';

function Mask({ variant, className, style }: { variant: keyof typeof MASKS; className?: string; style?: React.CSSProperties }) {
  const { src, ratio } = MASKS[variant];
  return (
    <span
      aria-hidden
      className={className}
      style={{
        display: 'inline-block',
        aspectRatio: ratio,
        backgroundColor: 'var(--brand)',
        WebkitMask: `url(${src}) center / contain no-repeat`,
        mask: `url(${src}) center / contain no-repeat`,
        ...style,
      }}
    />
  );
}

export function BrandLogo({ variant = 'lockup', className, style }: { variant?: Variant; className?: string; style?: React.CSSProperties }) {
  if (variant === 'horizontal') {
    // Shield at full height, wordmark at ~70% — the cap height lines up with
    // the shield's shoulders, as in the stacked icon.
    return (
      <span role="img" aria-label="Markt" className={cn(className)} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3em', ...style }}>
        <Mask variant="mark" style={{ height: '100%' }} />
        <Mask variant="wordmark" style={{ height: '68%' }} />
      </span>
    );
  }
  return (
    <span role="img" aria-label="Markt" className={cn(className)} style={{ display: 'inline-flex', ...style }}>
      <Mask variant={variant} style={{ height: '100%' }} />
    </span>
  );
}
