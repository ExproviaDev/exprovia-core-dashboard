'use client';

import { inputClass } from '@/components/ui';

type NavTab = { key: string; label: string; group: string };

/**
 * The tab list of a careers editor: grouped buttons on the left on a wide screen, one dropdown on a
 * phone (no sideways scrolling). onOpen decides whether switching is allowed (unsaved changes).
 */
export function TabNav({
  tabs,
  groups,
  current,
  onOpen,
  label,
}: {
  tabs: readonly NavTab[];
  groups: readonly string[];
  current: string;
  onOpen: (key: string) => void;
  /** "Part of the job" */
  label: string;
}) {
  return (
    <>
      <label className="block lg:hidden">
        <span className="mb-1.5 block text-sm font-semibold text-ink">{label}</span>
        <select className={inputClass} value={current} onChange={(e) => onOpen(e.target.value)}>
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {tabs
                .filter((t) => t.group === g)
                .map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      <nav aria-label={label} className="hidden lg:block">
        <div className="sticky top-4 space-y-4 rounded-3xl border border-line bg-surface p-3 shadow-sm">
          {groups.map((g) => (
            <div key={g} className="space-y-1 border-t border-line pt-3 first:border-t-0 first:pt-0">
              <p className="flex items-center gap-2 px-3 pb-1 text-xs font-bold tracking-wider text-ink uppercase">
                <span aria-hidden className="h-3.5 w-1 rounded-full bg-accent" />
                {g}
              </p>
              {tabs
                .filter((t) => t.group === g)
                .map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    aria-current={t.key === current ? 'page' : undefined}
                    onClick={() => onOpen(t.key)}
                    className={`block w-full rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
                      t.key === current
                        ? 'bg-accent-soft text-accent'
                        : 'text-ink-soft hover:bg-canvas hover:text-ink'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
            </div>
          ))}
        </div>
      </nav>
    </>
  );
}
