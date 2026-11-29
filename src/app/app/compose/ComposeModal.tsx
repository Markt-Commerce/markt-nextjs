'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Check, ChevronDown, Globe2, ImagePlus, Lock, Tag, Users, X } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/feed/Avatar';
import { cn } from '@/lib/cn';
import { formatNaira } from '@/lib/types/business';
import { createHomePostAction } from '../home/actions';
import { createCommunityAction, createProductAction, createRequestAction, getComposeContextAction, type ComposeContext } from './actions';
import { onCompose, type ComposeKind } from './compose-store';
import styles from './compose.module.css';

interface Viewer {
  username: string;
  avatarUrl?: string;
  role: 'buyer' | 'seller' | string;
}

const MAX_POST_CHARS = 2000;

/** Mobile's create menu, by role: buyers request + post; sellers product + post + community. */
function kindsFor(role: string): { kind: ComposeKind; label: string }[] {
  return role === 'seller'
    ? [
        { kind: 'post', label: 'Post' },
        { kind: 'product', label: 'Product' },
        { kind: 'community', label: 'Community' },
      ]
    : [
        { kind: 'post', label: 'Post' },
        { kind: 'request', label: 'Request' },
      ];
}

/** One instance, mounted by the /app layout; opened with openCompose(). */
export function ComposeModal({ viewer }: { viewer: Viewer }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ComposeKind>('post');
  const [nicheId, setNicheId] = useState<string | undefined>();
  const [ctx, setCtx] = useState<ComposeContext | null>(null);
  const kinds = kindsFor(viewer.role);

  const show = useCallback(
    (k: ComposeKind = 'post', niche?: string) => {
      setKind(kinds.some((x) => x.kind === k) ? k : 'post');
      setNicheId(niche);
      setOpen(true);
      getComposeContextAction().then(setCtx).catch(() => setCtx({ niches: [], products: [] }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [viewer.role]
  );

  useEffect(() => onCompose(({ kind: k, nicheId: n }) => show(k, n)), [show]);

  // `?compose=1` (old links, "New post" buttons rendered on the server) opens
  // the modal, then the param is dropped so a refresh doesn't reopen it.
  useEffect(() => {
    const c = search.get('compose');
    if (!c) return;
    const k = (['post', 'request', 'product', 'community'].includes(c) ? c : 'post') as ComposeKind;
    const niche = search.get('tab') ?? undefined;
    // Deferred a frame (not cancelled on cleanup): the replace below changes
    // `search`, and the open must survive that re-run.
    requestAnimationFrame(() => show(k, niche));
    const rest = new URLSearchParams(search);
    rest.delete('compose');
    router.replace(`${pathname}${rest.size ? `?${rest}` : ''}`, { scroll: false });
  }, [search, pathname, router, show]);

  const close = useCallback(() => setOpen(false), []);
  const done = (href: string) => {
    setOpen(false);
    router.push(href);
    router.refresh();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      label="Create"
      headerExtra={
        kind === 'post' ? (
          <Link href="/app/community/my-posts?tab=drafts" className={styles.drafts} onClick={close}>
            Drafts
          </Link>
        ) : null
      }
    >
      {kinds.length > 1 && (
        <div className={styles.kinds} role="tablist" aria-label="What do you want to create?">
          {kinds.map((k) => (
            <button
              key={k.kind}
              type="button"
              role="tab"
              aria-selected={kind === k.kind}
              className={cn(styles.kind, kind === k.kind && styles.kindOn)}
              onClick={() => setKind(k.kind)}
            >
              {k.label}
            </button>
          ))}
        </div>
      )}

      {kind === 'post' && <PostForm viewer={viewer} ctx={ctx} initialNiche={nicheId} onDone={done} />}
      {kind === 'request' && <RequestForm onDone={done} />}
      {kind === 'product' && <ProductForm onDone={done} />}
      {kind === 'community' && <CommunityForm onDone={done} />}
    </Modal>
  );
}

// --- Photos ----------------------------------------------------------------

function usePhotos(max: number) {
  const [items, setItems] = useState<{ file: File; url: string }[]>([]);
  const live = useRef(new Set<string>());
  useEffect(() => {
    const urls = live.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);
  const add = (list: FileList | null) => {
    const room = max - items.length;
    const next = Array.from(list ?? [])
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, Math.max(0, room))
      .map((file) => ({ file, url: URL.createObjectURL(file) }));
    next.forEach((n) => live.current.add(n.url));
    setItems((prev) => [...prev, ...next]);
  };
  const remove = (url: string) => {
    URL.revokeObjectURL(url);
    live.current.delete(url);
    setItems((prev) => prev.filter((p) => p.url !== url));
  };
  return { items, add, remove, full: items.length >= max };
}

function PhotoPreviews({ photos }: { photos: ReturnType<typeof usePhotos> }) {
  if (photos.items.length === 0) return null;
  return (
    <div className={styles.previews} data-count={Math.min(photos.items.length, 4)}>
      {photos.items.map((p, i) => (
        <div key={p.url} className={styles.preview}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.url} alt={`Selected photo ${i + 1}`} />
          <button type="button" onClick={() => photos.remove(p.url)} aria-label={`Remove photo ${i + 1}`}>
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

function PhotoButton({ photos, max }: { photos: ReturnType<typeof usePhotos>; max: number }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        className={styles.tool}
        onClick={() => input.current?.click()}
        disabled={photos.full}
        aria-label="Add photos"
        title={photos.full ? `Up to ${max} photos` : 'Add photos'}
      >
        <ImagePlus size={20} />
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          photos.add(e.target.files);
          e.target.value = '';
        }}
      />
    </>
  );
}

// --- Post ------------------------------------------------------------------

function PostForm({
  viewer,
  ctx,
  initialNiche,
  onDone,
}: {
  viewer: Viewer;
  ctx: ComposeContext | null;
  initialNiche?: string;
  onDone: (href: string) => void;
}) {
  const [text, setText] = useState('');
  const [niche, setNiche] = useState<string | undefined>(initialNiche);
  const [audienceOpen, setAudienceOpen] = useState(false);
  const [tagged, setTagged] = useState<ComposeContext['products'][number] | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const photos = usePhotos(4);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const audience = ctx?.niches.find((n) => n.id === niche);
  const tooLong = text.length > MAX_POST_CHARS;
  const canPost = !pending && !tooLong && (text.trim().length > 0 || photos.items.length > 0 || !!tagged);

  const submit = (status: 'active' | 'draft') => {
    if (!canPost) return;
    const fd = new FormData();
    fd.set('caption', text.trim());
    photos.items.forEach((p) => fd.append('images', p.file));
    if (tagged) fd.set('product_id', tagged.id);
    if (niche) fd.set('niche_id', niche);
    fd.set('status', status);
    setError('');
    start(async () => {
      const res = await createHomePostAction(fd);
      if (res.error) return setError(res.error);
      if (status === 'draft') return onDone('/app/community/my-posts?tab=drafts');
      const q = new URLSearchParams({ fresh: String(Date.now()) });
      if (niche) q.set('tab', niche);
      onDone(`/app/home?${q}`);
    });
  };

  return (
    <form
      className={styles.body}
      onSubmit={(e) => {
        e.preventDefault();
        submit('active');
      }}
    >
      <div className={styles.row}>
        <Avatar src={viewer.avatarUrl} name={viewer.username} size={40} />
        <div className={styles.main}>
          <div className={styles.audienceWrap}>
            <button type="button" className={styles.audience} onClick={() => setAudienceOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={audienceOpen}>
              {audience ? audience.name : 'Everyone'} <ChevronDown size={15} />
            </button>
            {audienceOpen && (
              <div className={styles.audienceMenu} role="listbox" aria-label="Choose audience">
                <p className={styles.audienceTitle}>Choose audience</p>
                {[{ id: undefined, name: 'Everyone' }, ...(ctx?.niches ?? [])].map((n) => (
                  <button
                    key={n.id ?? 'everyone'}
                    type="button"
                    role="option"
                    aria-selected={niche === n.id}
                    className={styles.audienceItem}
                    onClick={() => {
                      setNiche(n.id);
                      setAudienceOpen(false);
                      textRef.current?.focus();
                    }}
                  >
                    <span className={styles.audienceIcon}>{n.id ? <Users size={17} /> : <Globe2 size={17} />}</span>
                    <span className={styles.audienceName}>
                      {n.name}
                      <small>{n.id ? 'Community members and its tab' : 'Your followers and the For you feed'}</small>
                    </span>
                    {niche === n.id && <Check size={17} className={styles.audienceCheck} />}
                  </button>
                ))}
                {ctx && ctx.niches.length === 0 && <p className={styles.audienceHint}>Join a community to post into it.</p>}
              </div>
            )}
          </div>

          <textarea
            ref={textRef}
            data-autofocus
            className={styles.input}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = `${e.target.scrollHeight}px`;
            }}
            placeholder={audience ? `Share something with ${audience.name}…` : 'What’s happening?'}
            aria-label="Post text"
            rows={3}
          />

          <PhotoPreviews photos={photos} />

          {tagged && (
            <div className={styles.chip}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={tagged.image || '/markt-mark.png'} alt="" />
              <span>
                <strong>{tagged.name}</strong>
                {formatNaira(tagged.price)}
              </span>
              <button type="button" onClick={() => setTagged(null)} aria-label="Remove tagged product">
                <X size={14} />
              </button>
            </div>
          )}

          {pickerOpen && (ctx?.products.length ?? 0) > 0 && (
            <div className={styles.picker} role="listbox" aria-label="Tag one of your products">
              {ctx!.products.map((p) => (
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
                  <img src={p.image || '/markt-mark.png'} alt="" />
                  <span>{p.name}</span>
                  <small>{formatNaira(p.price)}</small>
                </button>
              ))}
            </div>
          )}

          <p className={styles.replyNote}>
            {audience ? <Lock size={15} /> : <Globe2 size={15} />}
            {audience ? `Posting in ${audience.name}` : 'Everyone can reply'}
          </p>
        </div>
      </div>

      {error && <p className={styles.error} role="alert">{error}</p>}

      <div className={styles.bar}>
        <div className={styles.tools}>
          <PhotoButton photos={photos} max={4} />
          {(ctx?.products.length ?? 0) > 0 && (
            <button type="button" className={styles.tool} onClick={() => setPickerOpen((o) => !o)} aria-expanded={pickerOpen} aria-label="Tag a product" title="Tag a product">
              <Tag size={20} />
            </button>
          )}
        </div>
        <div className={styles.submitGroup}>
          {text.length > MAX_POST_CHARS * 0.8 && (
            <span className={tooLong ? styles.over : styles.count}>{MAX_POST_CHARS - text.length}</span>
          )}
          {!niche && (
            <button type="button" className={styles.secondary} disabled={!canPost} onClick={() => submit('draft')}>
              Save draft
            </button>
          )}
          <button type="submit" className={styles.primary} disabled={!canPost}>
            {pending ? 'Posting…' : 'Post'}
          </button>
        </div>
      </div>
    </form>
  );
}

// --- Request / Product / Community ------------------------------------------

function useSubmit(action: (fd: FormData) => Promise<{ ok: true; href: string } | { ok: false; error: string }>, onDone: (href: string) => void) {
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const submit = (fd: FormData) => {
    setError('');
    start(async () => {
      const res = await action(fd);
      if (res.ok) onDone(res.href);
      else setError(res.error);
    });
  };
  return { error, pending, submit };
}

function RequestForm({ onDone }: { onDone: (href: string) => void }) {
  const photos = usePhotos(4);
  const { error, pending, submit } = useSubmit(createRequestAction, onDone);
  return (
    <form
      className={styles.body}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        photos.items.forEach((p) => fd.append('images', p.file));
        submit(fd);
      }}
    >
      <p className={styles.lede}>Tell sellers what you need. They’ll send you offers.</p>
      <label className={styles.field}>
        <span>Title</span>
        <input name="title" required minLength={3} maxLength={120} placeholder="e.g. Size 42 white sneakers" data-autofocus />
      </label>
      <label className={styles.field}>
        <span>What are you looking for?</span>
        <textarea name="description" required rows={4} maxLength={2000} placeholder="Condition, colour, when you need it…" />
      </label>
      <label className={styles.field}>
        <span>Budget (₦) · optional</span>
        <input name="budget" inputMode="decimal" placeholder="25,000" />
      </label>
      <PhotoPreviews photos={photos} />
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.bar}>
        <div className={styles.tools}>
          <PhotoButton photos={photos} max={4} />
        </div>
        <button type="submit" className={styles.primary} disabled={pending}>
          {pending ? 'Posting…' : 'Post request'}
        </button>
      </div>
    </form>
  );
}

function ProductForm({ onDone }: { onDone: (href: string) => void }) {
  const photos = usePhotos(8);
  const { error, pending, submit } = useSubmit(createProductAction, onDone);
  return (
    <form
      className={styles.body}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        photos.items.forEach((p) => fd.append('images', p.file));
        submit(fd);
      }}
    >
      <p className={styles.lede}>List a new item in your shop. It goes live in the feed and marketplace.</p>
      <label className={styles.field}>
        <span>Product name</span>
        <input name="name" required minLength={2} maxLength={100} placeholder="Ankara star-print shirt" data-autofocus />
      </label>
      <div className={styles.fieldRow}>
        <label className={styles.field}>
          <span>Price (₦)</span>
          <input name="price" required type="number" min="0.01" step="0.01" placeholder="18500" />
        </label>
        <label className={styles.field}>
          <span>Was (₦) · optional</span>
          <input name="compare_at_price" type="number" min="0.01" step="0.01" placeholder="22000" />
        </label>
        <label className={styles.field}>
          <span>Stock</span>
          <input name="stock" required type="number" min="0" step="1" defaultValue={1} />
        </label>
      </div>
      <label className={styles.field}>
        <span>Description</span>
        <textarea name="description" rows={4} maxLength={2000} placeholder="Material, sizes, what’s included…" />
      </label>
      <PhotoPreviews photos={photos} />
      {photos.items.length === 0 && <p className={styles.hint}>Listings with photos sell far better — add up to 8.</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.bar}>
        <div className={styles.tools}>
          <PhotoButton photos={photos} max={8} />
        </div>
        <button type="submit" className={styles.primary} disabled={pending}>
          {pending ? 'Publishing…' : 'Publish product'}
        </button>
      </div>
    </form>
  );
}

function CommunityForm({ onDone }: { onDone: (href: string) => void }) {
  const { error, pending, submit } = useSubmit(createCommunityAction, onDone);
  return (
    <form
      className={styles.body}
      onSubmit={(e) => {
        e.preventDefault();
        submit(new FormData(e.currentTarget));
      }}
    >
      <p className={styles.lede}>Start a topic-based community for your audience. It shows up as a tab for everyone who joins.</p>
      <label className={styles.field}>
        <span>Name</span>
        <input name="name" required minLength={3} maxLength={80} placeholder="Ibadan Foodies" data-autofocus />
      </label>
      <label className={styles.field}>
        <span>What’s it about?</span>
        <textarea name="description" required rows={3} maxLength={500} placeholder="Recipes, market finds and where to eat in Ibadan." />
      </label>
      <fieldset className={styles.choice}>
        <legend>Who can join</legend>
        <label>
          <input type="radio" name="visibility" value="public" defaultChecked />
          <Globe2 size={17} /> <span><strong>Public</strong> Anyone can find and join</span>
        </label>
        <label>
          <input type="radio" name="visibility" value="private" />
          <Lock size={17} /> <span><strong>Private</strong> Only people you approve</span>
        </label>
      </fieldset>
      <label className={styles.toggle}>
        <input type="checkbox" name="allow_buyer_posts" defaultChecked /> Let buyers post, not just sellers
      </label>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.bar}>
        <span />
        <button type="submit" className={styles.primary} disabled={pending}>
          {pending ? 'Creating…' : 'Create community'}
        </button>
      </div>
    </form>
  );
}
