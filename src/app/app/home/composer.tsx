'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ImagePlus, Tag, X } from 'lucide-react';
import { Avatar } from '@/components/feed/Avatar';
import { formatNaira } from '@/lib/types/business';
import { createHomePostAction } from './actions';
import styles from './home.module.css';

export interface TaggableProduct {
  id: string;
  name: string;
  price: number;
  image?: string;
}

const MAX_IMAGES = 4;
const MAX_CHARS = 2000;

interface Props {
  products: TaggableProduct[];
  avatarUrl?: string;
  name: string;
  autoFocus?: boolean;
  /** Post into this community instead of the main feed. */
  nicheId?: string;
  nicheName?: string;
}

/** X-style inline composer at the top of the timeline. */
export function HomeComposer({ products, avatarUrl, name, autoFocus, nicheId, nicheName }: Props) {
  const router = useRouter();
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [files, setFiles] = useState<{ file: File; url: string }[]>([]);
  const [tagged, setTagged] = useState<TaggableProduct | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (autoFocus) {
      textRef.current?.focus();
      textRef.current?.scrollIntoView({ block: 'center' });
    }
  }, [autoFocus]);

  // Preview object URLs are released when a photo is removed, after posting,
  // and on unmount — never while still on screen.
  const liveUrls = useRef(new Set<string>());
  useEffect(() => {
    const urls = liveUrls.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);
  const clearFiles = (keep: (f: { url: string }) => boolean = () => false) => {
    files.filter((f) => !keep(f)).forEach((f) => {
      URL.revokeObjectURL(f.url);
      liveUrls.current.delete(f.url);
    });
    setFiles((prev) => prev.filter(keep));
  };

  const autosize = () => {
    const el = textRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const room = MAX_IMAGES - files.length;
    const picked = Array.from(e.target.files ?? [])
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, Math.max(0, room))
      .map((file) => ({ file, url: URL.createObjectURL(file) }));
    picked.forEach((p) => liveUrls.current.add(p.url));
    setFiles((prev) => [...prev, ...picked]);
    e.target.value = '';
  };

  const canPost = !pending && text.length <= MAX_CHARS && (text.trim().length > 0 || files.length > 0 || !!tagged);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canPost) return;
    const fd = new FormData();
    fd.set('caption', text.trim());
    files.forEach((f) => fd.append('images', f.file));
    if (tagged) fd.set('product_id', tagged.id);
    if (nicheId) fd.set('niche_id', nicheId);
    setError('');
    startTransition(async () => {
      const res = await createHomePostAction(fd);
      if (res.error) {
        setError(res.error);
        return;
      }
      setText('');
      clearFiles();
      setTagged(null);
      if (textRef.current) textRef.current.style.height = '';
      // Reload this tab with the server's feed cache bypassed, so the new
      // post is there (mobile does the same force-refresh after creating).
      const q = new URLSearchParams({ fresh: String(Date.now()) });
      if (nicheId) q.set('tab', nicheId);
      router.replace(`/app/home?${q}`, { scroll: false });
    });
  };

  const remaining = MAX_CHARS - text.length;

  return (
    <form className={styles.composer} onSubmit={submit}>
      <Avatar src={avatarUrl} name={name} size={40} />
      <div className={styles.composerMain}>
        <textarea
          ref={textRef}
          className={styles.composerInput}
          placeholder={nicheName ? `Share something with ${nicheName}…` : 'What are you finding, making, or selling?'}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            autosize();
          }}
          rows={1}
          aria-label="Post text"
        />

        {files.length > 0 && (
          <div className={styles.composerPreviews} data-count={files.length}>
            {files.map((f, i) => (
              <div key={f.url} className={styles.composerPreview}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt={`Selected photo ${i + 1}`} />
                <button type="button" onClick={() => clearFiles((p) => p.url !== f.url)} aria-label="Remove photo">
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}

        {tagged && (
          <div className={styles.taggedChip}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={tagged.image || '/Logo.png'} alt="" />
            <span className={styles.taggedChipText}>
              <strong>{tagged.name}</strong>
              <span>{formatNaira(tagged.price)}</span>
            </span>
            <button type="button" onClick={() => setTagged(null)} aria-label="Remove tagged product">
              <X size={14} />
            </button>
          </div>
        )}

        {pickerOpen && products.length > 0 && (
          <div className={styles.picker} role="listbox" aria-label="Tag one of your products">
            {products.map((p) => (
              <button
                key={p.id}
                type="button"
                role="option"
                aria-selected={tagged?.id === p.id}
                className={styles.pickerItem}
                onClick={() => {
                  setTagged(p);
                  setPickerOpen(false);
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image || '/Logo.png'} alt="" />
                <span>{p.name}</span>
                <span className={styles.pickerPrice}>{formatNaira(p.price)}</span>
              </button>
            ))}
          </div>
        )}

        {error && <p className={styles.composerError} role="alert">{error}</p>}

        <div className={styles.composerBar}>
          <div className={styles.composerTools}>
            <button
              type="button"
              className={styles.toolBtn}
              onClick={() => fileRef.current?.click()}
              disabled={files.length >= MAX_IMAGES}
              aria-label="Add photos"
              title={files.length >= MAX_IMAGES ? `Up to ${MAX_IMAGES} photos` : 'Add photos'}
            >
              <ImagePlus size={19} />
            </button>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={onPick} />
            {products.length > 0 && (
              <button
                type="button"
                className={styles.toolBtn}
                onClick={() => setPickerOpen((o) => !o)}
                aria-expanded={pickerOpen}
                aria-label="Tag a product"
                title="Tag a product"
              >
                <Tag size={19} />
              </button>
            )}
          </div>
          <div className={styles.composerSubmit}>
            {text.length > MAX_CHARS * 0.8 && (
              <span className={remaining < 0 ? styles.charOver : styles.charCount}>{remaining}</span>
            )}
            <button type="submit" className={styles.postBtn} disabled={!canPost}>
              {pending ? 'Posting…' : 'Post'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
