import { cn } from '@/lib/cn';
import styles from './feed.module.css';

export interface GridMedia {
  url: string;
  type?: string;
  alt?: string;
}

const MAX_TILES = 4;

function isVideo(m: GridMedia) {
  return (m.type ?? '').toLowerCase().includes('video') || /\.(mp4|mov|webm|m3u8)(\?|$)/i.test(m.url);
}

/**
 * X-style media layout: 1 full width, 2 side by side, 3 as one tall + two
 * stacked, 4 as a 2×2. Anything past four shows as "+N" on the last tile.
 */
export function MediaGrid({ media }: { media: GridMedia[] }) {
  const items = media.filter((m) => !!m.url);
  if (items.length === 0) return null;
  const shown = items.slice(0, MAX_TILES);
  const extra = items.length - shown.length;

  return (
    <div className={cn(styles.mediaGrid, styles[`mediaGrid${shown.length}` as keyof typeof styles])}>
      {shown.map((m, i) => (
        <div key={`${m.url}-${i}`} className={styles.mediaTile}>
          {isVideo(m) ? (
            <video src={m.url} controls preload="metadata" playsInline className={styles.mediaEl} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={m.url} alt={m.alt ?? ''} loading="lazy" className={styles.mediaEl} />
          )}
          {extra > 0 && i === shown.length - 1 && <span className={styles.mediaMore}>+{extra}</span>}
        </div>
      ))}
    </div>
  );
}
