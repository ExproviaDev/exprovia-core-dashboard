'use client';

import { useSyncExternalStore } from 'react';

type Toast = { id: number; tone: 'red' | 'green'; title?: string; message: string };

// Tiny global store, so toast() works anywhere (also outside components, e.g. in showApiError)
let items: Toast[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
let nextId = 1;

export function dismissToast(id: number) {
  items = items.filter((x) => x.id !== id);
  emit();
}

export function toast(t: Omit<Toast, 'id'>) {
  const item = { ...t, id: nextId++ };
  items = [...items, item];
  emit();
  setTimeout(() => dismissToast(item.id), 6000);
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
  return (
    <div
      className="fixed right-4 bottom-4 left-4 z-50 flex flex-col items-end gap-2 sm:left-auto"
      aria-live="polite"
    >
      {list.map((t) => {
        const tone = tones[t.tone];
        return (
          <div
            key={t.id}
            role="status"
            className="relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-2xl border border-line bg-surface p-4 pl-5 text-sm shadow-xl shadow-ink/10"
          >
            <span className={`absolute inset-y-0 left-0 w-1.5 ${tone.bar}`} />
            <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${tone.icon}`}>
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
              className="rounded-full p-1 text-ink-faint transition hover:bg-canvas hover:text-ink"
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
}
