'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { DataTable } from '@/components/DataTable';
import { Button, inputClass } from '@/components/ui';
import { api } from '@/lib/api';
import { downloadLeads } from '@/lib/download';
import { fmtDate } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import { useUrlState } from '@/lib/useUrlState';
import { LEAD_STATUS, leadFilters, SYNC_STATUS, toLeadQuery } from '@/schemas/lead';
import { ExportMenu, type ExportType } from './ExportMenu';
import { LeadDrawer } from './LeadDrawer';
import { LeadFormOptionsDrawer } from './LeadFormOptionsDrawer';
import { SendEmailModal, type Audience } from './SendEmailModal';
import {
  EmailBadge,
  STATUS_LABEL,
  StatusBadge,
  SYNC_LABEL,
  SyncBadge,
  type LeadRow,
  type LeadSite,
} from './types';

const FILTERS = ['siteId', 'status', 'syncStatus', 'canEmail', 'from', 'to'];
const label = 'block text-xs font-medium text-ink-soft';

export default function LeadsPage() {
  const { sp, update } = useUrlState();
  const [exporting, setExporting] = useState(false);
  // picked rows stay picked across pages; a new filter starts again
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [sendOpen, setSendOpen] = useState(false);
  const [formOptionsOpen, setFormOptionsOpen] = useState(false);
  const filterKey = FILTERS.map((k) => sp.get(k) ?? '').join('|') + '|' + (sp.get('q') ?? '');
  const [shownKey, setShownKey] = useState(filterKey);
  if (shownKey !== filterKey) {
    setShownKey(filterKey);
    setPicked(new Set());
  }

  const sites = useQuery({ queryKey: ['lead-sites'], queryFn: () => api.get<LeadSite[]>('/leads/sites') });
  const f = leadFilters.safeParse(Object.fromEntries(sp));
  const raw = (k: string) => sp.get(k) ?? '';
  const set = (k: string, v: string) => update({ [k]: v || undefined, page: undefined });
  const openId = sp.get('lead');

  // the filters on the page, as the API wants them
  const query = () => (f.success ? toLeadQuery({ ...f.data, q: sp.get('q') ?? undefined }) : {});

  async function exportAs(type: ExportType) {
    if (!f.success) return;
    setExporting(true);
    try {
      await downloadLeads(query(), type);
    } catch (err) {
      showApiError(err);
    } finally {
      setExporting(false);
    }
  }

  const audience: Audience = picked.size ? { leadIds: [...picked] } : { filter: query() };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Leads</h1>
          <p className="text-ink-soft">Everyone who filled in a contact form on any website, newest first.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setFormOptionsOpen(true)}>Lead form options</Button>
          <ExportMenu onPick={exportAs} loading={exporting} disabled={!f.success} />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3 rounded-3xl border border-line bg-surface p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <label className="space-y-1">
          <span className={label}>Website</span>
          <select
            className={inputClass}
            // the options load later than the page: until then show "All", or the URL value is lost
            value={sites.data ? raw('siteId') : ''}
            disabled={!sites.data}
            onChange={(e) => set('siteId', e.target.value)}
          >
            <option value="">{sites.isPending ? 'Loading…' : 'All websites'}</option>
            {sites.data?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.isActive ? '' : ' (turned off)'}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className={label}>Status</span>
          <select
            className={inputClass}
            value={raw('status')}
            onChange={(e) => set('status', e.target.value)}
          >
            <option value="">All</option>
            {LEAD_STATUS.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className={label}>CRM sync</span>
          <select
            className={inputClass}
            value={raw('syncStatus')}
            onChange={(e) => set('syncStatus', e.target.value)}
          >
            <option value="">All</option>
            {SYNC_STATUS.map((s) => (
              <option key={s} value={s}>
                {SYNC_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className={label}>Promotional email</span>
          <select
            className={inputClass}
            value={['yes', 'no'].includes(raw('canEmail')) ? raw('canEmail') : ''}
            onChange={(e) => set('canEmail', e.target.value)}
          >
            <option value="">Everyone</option>
            <option value="yes">Can get email</option>
            <option value="no">Cannot (no email, no consent or unsubscribed)</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className={label}>From</span>
          <input
            type="date"
            className={inputClass}
            value={raw('from')}
            max={raw('to') || undefined}
            onChange={(e) => set('from', e.target.value)}
          />
        </label>
        <label className="space-y-1">
          <span className={label}>To</span>
          <input
            type="date"
            className={inputClass}
            value={raw('to')}
            min={raw('from') || undefined}
            aria-invalid={!f.success || undefined}
            aria-describedby={f.success ? undefined : 'to-error'}
            onChange={(e) => set('to', e.target.value)}
          />
          {!f.success && (
            <span id="to-error" role="alert" className="block text-sm text-danger">
              {f.error.issues[0]?.message}
            </span>
          )}
        </label>
      </div>

      {/* what "Send email" will use: the ticked rows, or the whole filtered list */}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-soft" aria-live="polite">
          {picked.size ? (
            <>
              <b className="text-ink">{picked.size}</b> picked.{' '}
              <button
                type="button"
                onClick={() => setPicked(new Set())}
                className="font-medium text-accent underline"
              >
                Clear
              </button>
            </>
          ) : (
            'Tick leads to email only them, or email everyone in this list.'
          )}
        </p>
        <Button variant="primary" disabled={!f.success} onClick={() => setSendOpen(true)}>
          {picked.size ? `Email ${picked.size} picked` : 'Email everyone in this list'}
        </Button>
      </div>

      <DataTable<LeadRow>
        path="/leads"
        selection={{ selected: picked, onChange: setPicked, rowName: (l) => `Pick ${l.fullName}` }}
        filters={FILTERS}
        mapParams={toLeadQuery}
        enabled={f.success}
        searchPlaceholder="Search name or email"
        noun={['lead', 'leads']}
        emptyText={
          FILTERS.some((k) => sp.get(k)) || sp.get('q') ? 'No leads match these filters.' : 'No leads yet.'
        }
        onRowClick={(l) => update({ lead: l.id })}
        rowLabel={(l) => `Open lead from ${l.fullName}`}
        columns={[
          {
            key: 'createdAt',
            label: 'Received',
            sortable: true,
            render: (l) => <span className="whitespace-nowrap text-ink-soft">{fmtDate(l.createdAt)}</span>,
          },
          {
            key: 'fullName',
            label: 'Name',
            sortable: true,
            render: (l) => (
              <span className="block min-w-0">
                <span className="block font-medium break-words text-ink">{l.fullName}</span>
                <span className="block max-w-64 truncate text-xs text-ink-soft" title={l.email ?? undefined}>
                  {l.email ?? 'No email'}
                </span>
              </span>
            ),
          },
          {
            key: 'siteName',
            label: 'Website',
            className: 'hidden md:table-cell',
            render: (l) => <span className="whitespace-nowrap">{l.siteName}</span>,
          },
          { key: 'status', label: 'Status', sortable: true, render: (l) => <StatusBadge s={l.status} /> },
          {
            key: 'marketingConsent',
            label: 'Email',
            className: 'hidden lg:table-cell',
            render: (l) => <EmailBadge l={l} />,
          },
          {
            key: 'thirdPartySyncStatus',
            label: 'CRM',
            className: 'hidden sm:table-cell',
            render: (l) => <SyncBadge s={l.thirdPartySyncStatus} />,
          },
        ]}
      />

      {openId && <LeadDrawer id={openId} onClose={() => update({ lead: undefined })} />}
      {formOptionsOpen && <LeadFormOptionsDrawer onClose={() => setFormOptionsOpen(false)} />}
      {sendOpen && (
        <SendEmailModal
          open
          onClose={() => setSendOpen(false)}
          audience={audience}
          onSent={() => setPicked(new Set())}
        />
      )}
    </div>
  );
}
