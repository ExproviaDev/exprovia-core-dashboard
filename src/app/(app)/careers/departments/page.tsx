'use client';

import { useQuery } from '@tanstack/react-query';
import { CategoryCount, CategoryListPage } from '@/components/CategoryListPage';
import { api } from '@/lib/api';
import type { Department } from '../types';
import { DEPARTMENTS_KEY, DepartmentDrawer } from './DepartmentDrawer';

const TONE_CLASS: Record<Department['tone'], string> = {
  p: 'bg-accent/10 text-accent',
  s: 'bg-success-soft text-success',
  t: 'bg-warning-soft text-warning',
};

/** /careers/departments — the job board's tabs, in this order */
export default function DepartmentsPage() {
  return (
    <CategoryListPage
      backHref="/careers"
      backLabel="All jobs"
      title="Departments"
      intro="The tabs of the job board on /careers, in this order. Every job is in one department."
      emptyText="A job needs a department."
      query={useQuery({
        queryKey: DEPARTMENTS_KEY,
        queryFn: () => api.get<Department[]>('/careers/departments'),
      })}
      queryKey={DEPARTMENTS_KEY}
      reorderPath="/careers/departments/reorder"
      noun={['department', 'departments']}
      name={(d) => d.label}
      visual={(d) => (
        <span
          aria-hidden
          className={`grid size-9 shrink-0 place-items-center rounded-xl border border-line font-bold ${TONE_CLASS[d.tone]}`}
        >
          {d.label.slice(0, 1).toUpperCase()}
        </span>
      )}
      details={(d) => (
        <>
          <p className="font-bold break-words text-ink">{d.label}</p>
          <p className="text-xs text-ink-faint">
            <span className="font-mono break-all">{d.slug}</span>
            {d.jobCount !== undefined && (
              <>
                {' · '}
                <CategoryCount
                  count={d.jobCount}
                  noun={['job', 'jobs']}
                  href={`/careers?departmentId=${d.id}`}
                />
              </>
            )}
          </p>
        </>
      )}
      drawer={(d, close) => <DepartmentDrawer department={d} onClose={close} />}
    />
  );
}
