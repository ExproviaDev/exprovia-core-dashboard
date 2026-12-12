'use client';

import type { SiteOption } from '../sites/types';
import { siteNames } from '../services/websites';

/** "On every website" / "On no website" / "Only on: A, B", like the Service categories list */
export function SitesLine({ sites, ids }: { sites: SiteOption[] | undefined; ids: string[] }) {
  return (
    <span className="text-xs text-ink-soft">
      {!!sites?.length && sites.every((s) => ids.includes(s.id)) ? (
        'On every website'
      ) : ids.length === 0 ? (
        <span className="font-semibold text-warning">On no website</span>
      ) : (
        <>
          <span className="font-semibold text-warning">Only on:</span>{' '}
          {siteNames(sites, ids).join(', ') || `${ids.length} websites`}
        </>
      )}
    </span>
  );
}
