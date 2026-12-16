'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

/**
 * Read and change ?key=value in the URL. undefined or '' removes the key.
 * `page: undefined` (a new filter, search or sort) also drops ?cursor=: the list starts over at page 1.
 */
export function useUrlState() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  function update(patch: Record<string, string | number | undefined>, mode: 'push' | 'replace' = 'push') {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === '') next.delete(k);
      else next.set(k, String(v));
    }
    if ('page' in patch && patch.page === undefined) next.delete('cursor');
    const qs = next.toString();
    router[mode](qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return { sp, update };
}
