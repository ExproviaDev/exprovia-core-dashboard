'use client';

import { inputClass } from '@/components/ui';
import { useUrlState } from '@/lib/useUrlState';
import { useSiteOptions } from '../services/websites';

/**
 * Which website's careers page or form is open: ?site=<id>, else exprovia-main (careers runs there for
 * now), else the first website. Picking another one opens its first tab.
 */
export function useCareerSite() {
  const sites = useSiteOptions();
  const { sp, update } = useUrlState();
  const list = sites.data ?? [];
  const wanted = sp.get('site');
  const site = list.find((s) => s.id === wanted) ?? list.find((s) => s.slug === 'exprovia-main') ?? list[0];
  return { sites, site, pick: (id: string) => update({ site: id, tab: undefined }) };
}

export function CareerSiteSelect({
  sites,
  value,
  onChange,
}: {
  sites: { id: string; name: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <label className="block w-full sm:w-64">
      <span className="mb-1.5 block text-sm font-semibold text-ink">Website</span>
      <select className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}>
        {sites.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    </label>
  );
}
