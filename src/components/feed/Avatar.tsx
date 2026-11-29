import { cn } from '@/lib/cn';
import styles from './feed.module.css';

/** Round avatar; falls back to the name's initial when there's no usable URL. */
export function Avatar({ src, name, size = 40, className }: { src?: string | null; name?: string | null; size?: number; className?: string }) {
  const usable = src && /^https?:\/\//i.test(src) ? src : null;
  const initial = (name ?? '?').trim().charAt(0).toUpperCase() || '?';
  return (
    <span className={cn(styles.avatar, className)} style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden>
      {usable ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={usable} alt="" loading="lazy" />
      ) : (
        initial
      )}
    </span>
  );
}
