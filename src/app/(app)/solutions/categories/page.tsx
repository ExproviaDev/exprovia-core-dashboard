'use client';

import { CategoryCount, CategoryListPage } from '@/components/CategoryListPage';
import { SolutionIconPreview } from '@/components/IconPreview';
import { Badge } from '@/components/ui';
import { useSiteOptions } from '../../services/websites';
import { STATUS_LABEL } from '../../services/types';
import { SitesLine } from '../SitesLine';
import { GROUPS_KEY, useGroups } from '../types';
import { GroupDrawer } from './GroupDrawer';

/** /solutions/categories — the solution groups: mega menu columns and /solutions sections */
export default function SolutionGroupsPage() {
  const sites = useSiteOptions();
  const list = useGroups();
  return (
    <CategoryListPage
      backHref="/solutions"
      backLabel="All solutions"
      title="Solution categories"
      intro="Each category is a column in the Solutions menu and a section on /solutions (By industry, By business goal …). A website shows the live categories it is on. Moving one here sets this order on every website."
      emptyText="A solution page needs a category first."
      query={list}
      queryKey={GROUPS_KEY}
      reorderPath="/solution-groups/reorder"
      name={(g) => g.label}
      visual={(g) => <SolutionIconPreview icon={g.icon} iconUrl={g.iconUrl} />}
      details={(g) => (
        <>
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-bold break-words text-ink">{g.label}</span>
            <Badge tone={g.status === 'published' ? 'green' : 'gray'}>{STATUS_LABEL[g.status]}</Badge>
          </p>
          <p className="text-sm break-words text-ink-soft">{g.title}</p>
          <p className="text-xs text-ink-faint">
            <span className="font-mono break-all">/solutions#{g.anchor ?? g.slug}</span> ·{' '}
            <CategoryCount
              count={g.solutionCount}
              noun={['solution', 'solutions']}
              href={`/solutions?groupId=${g.id}`}
            />
          </p>
          <p>
            <SitesLine sites={sites.data} ids={g.siteIds} />
          </p>
        </>
      )}
      drawer={(g, close) => (
        <GroupDrawer id={g?.id ?? null} solutionCount={g?.solutionCount ?? 0} onClose={close} />
      )}
    />
  );
}
