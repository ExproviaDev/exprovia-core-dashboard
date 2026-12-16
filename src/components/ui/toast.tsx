'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

type Toast = {
  id: number;
  tone: 'red' | 'green';
  title?: string;
  message: string;
  /**
   * A new toast takes the place of the one with the same tag, instead of piling up on the screen.
   * Leave it out and every toast shares one tag: one toast at a time. Give two toasts different
   * tags only when both must stay on the screen together.
   */
  tag: string;
  /** sliding away: gone from the list once its animation is over */
  leaving?: boolean;
};

const SHARED_TAG = 'toast';
/** How long a toast takes to slide away (the toast-out animation in globals.css) */
export const LEAVE_MS = 200;

// Tiny global store, so toast() works anywhere (also outside components, e.g. in showApiError)
let items: Toast[] = [];
// An open modal <dialog> (drawer, modal) sits in the browser's top layer, above any z-index,
// and makes the rest of the page unclickable. So the toasts go inside the topmost open
// dialog (as a popover, so above it too), where their close button still works.
let host: HTMLDialogElement | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
let nextId = 1;
/** tag → the toast that comes in once the one it replaces has slid away (the newest wins) */
const waiting = new Map<string, Toast>();

export function dismissToast(id: number) {
  if (!items.some((x) => x.id === id && !x.leaving)) return;
  items = items.map((x) => (x.id === id ? { ...x, leaving: true } : x));
  emit();
  setTimeout(() => {
    items = items.filter((x) => x.id !== id);
    emit();
  }, LEAVE_MS);
}

/** On the screen, in the place of the one of its tag that slid away (or at the end), for 6 seconds */
function show(item: Toast) {
  const gone = items.findIndex((x) => x.tag === item.tag && x.leaving);
  items = gone === -1 ? [...items, item] : items.map((x, i) => (i === gone ? item : x));
  emit();
  setTimeout(() => dismissToast(item.id), 6000);
}

/** The toasts on the screen now, not the ones sliding away (for tests) */
export const shownToasts = (): readonly Toast[] => items.filter((x) => !x.leaving);

export function toast(t: Omit<Toast, 'id' | 'tag'> & { tag?: string }) {
  // a new id: the old toast's timer finds nothing to close, and this one gets its full 6 seconds
  const item: Toast = { ...t, tag: t.tag ?? SHARED_TAG, id: nextId++ };
  const open = typeof document === 'undefined' ? [] : document.querySelectorAll('dialog:modal');
  host = (open[open.length - 1] as HTMLDialogElement | undefined) ?? null;
  // the old one is already sliding away: the newest comes in after it
  if (waiting.has(item.tag)) return void waiting.set(item.tag, item);
  const old = items.find((x) => x.tag === item.tag && !x.leaving);
  if (!old) return show(item);
  // the old one slides away first, then the new one slides up into its place: the change shows,
  // even when the new toast says the same thing
  waiting.set(item.tag, item);
  items = items.map((x) => (x === old ? { ...x, leaving: true } : x));
  emit();
  setTimeout(() => {
    const next = waiting.get(item.tag)!;
    waiting.delete(item.tag);
    show(next);
  }, LEAVE_MS);
}

/** That dialog closed or was removed: the toasts go back to the page, not away with it */
function leaveHost() {
  host = null;
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const none: Toast[] = [];

const tones = {
  red: { bar: 'bg-danger', icon: 'bg-danger-soft text-danger', path: 'M12 8v5m0 3h.01' },
  green: { bar: 'bg-success', icon: 'bg-success-soft text-success', path: 'm8 12.5 2.5 2.5L16 9.5' },
};

export function Toaster() {
  const list = useSyncExternalStore(
    subscribe,
    () => items,
    () => none,
  );
  const inside = useSyncExternalStore(
    subscribe,
    () => host,
    () => null,
  );
  const ref = useRef<HTMLDivElement>(null);
  const last = list.at(-1)?.id;
  // React removes a closed drawer without a close event, so watch the page for it
  useEffect(() => {
    if (!inside) return;
    const check = () => {
      if (!inside.isConnected || !inside.open) leaveHost();
    };
    const seen = new MutationObserver(check);
    seen.observe(document.body, { childList: true, subtree: true });
    inside.addEventListener('close', check);
    return () => {
      seen.disconnect();
      inside.removeEventListener('close', check);
    };
  }, [inside]);
  useEffect(() => {
    const el = ref.current;
    // not in the page: its dialog was just removed; the observer above moves it back
    if (!el?.showPopover || !el.isConnected) return;
    if (el.matches(':popover-open')) el.hidePopover();
    if (last !== undefined) el.showPopover(); // again, so it is above a dialog opened since
  }, [last, inside]);
  const box = (
    <div
      ref={ref}
      popover="manual"
      className="fixed inset-auto right-4 bottom-4 left-4 m-0 flex-col items-end gap-2 overflow-visible border-0 bg-transparent p-0 open:flex sm:left-auto"
      aria-live="polite"
    >
      {list.map((t) => {
        const tone = tones[t.tone];
        return (
          <div
            key={t.id}
            role="status"
            aria-hidden={t.leaving || undefined}
            className={`relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-2xl border border-line bg-surface p-4 pl-5 text-sm shadow-xl shadow-ink/10 ${t.leaving ? 'pointer-events-none motion-safe:animate-toast-out motion-reduce:opacity-0' : 'motion-safe:animate-toast-in'}`}
          >
            <span className={`absolute inset-y-0 left-0 w-1.5 ${tone.bar}`} />
            <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${tone.icon}`}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                strokeLinecap="round"
                className="size-4"
                aria-hidden
              >
                <path d={tone.path} />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              {t.title && <p className="font-semibold text-ink">{t.title}</p>}
              <p className="break-words text-ink-soft">{t.message}</p>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => dismissToast(t.id)}
              className="rounded-lg p-1 text-ink-faint transition hover:bg-canvas hover:text-ink"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                className="size-4"
                aria-hidden
              >
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
        );
      })}
    </div>
  );
  return inside?.isConnected ? createPortal(box, inside) : box;
}
