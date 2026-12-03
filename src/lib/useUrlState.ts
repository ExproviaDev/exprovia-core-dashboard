'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

/** Read and change ?key=value in the URL. undefined or '' removes the key. */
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
    const qs = next.toString();
    router[mode](qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return { sp, update };
}
