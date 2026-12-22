import { Badge } from '@/components/ui';
import type { LeadStatus, SyncStatus } from '@/schemas/lead';

export type LeadSite = { id: string; name: string; isActive: boolean };

export type LeadRow = {
  id: string;
  siteId: string;
  siteName: string;
  fullName: string;
  email: string | null; // null: the website's form does not require it
  phone: string | null;
  status: LeadStatus;
  thirdPartySyncStatus: SyncStatus;
  sourcePageUrl: string;
  createdAt: string;
  company: string | null;
  serviceInterest: string | null;
  goal: string | null;
  budget: string | null;
  projectType: string | null;
  marketingConsent: boolean;
  unsubscribed: boolean; // on the do-not-email list (unsubscribed, bounced, marked as spam)
};

/** GET /leads/:id — every column plus the site name. thirdPartyLogs = the last CRM attempt. */
export type Lead = Omit<LeadRow, 'siteId'> & {
  sourceSiteId: string;
  message: string;
  extraFields: Record<string, unknown> | null;
  thirdPartyLogs: { at?: string; status?: number; body?: string; error?: string } | null;
  notifiedAt: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  consentAt: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  referrer: string | null;
};

export const STATUS_LABEL: Record<LeadStatus, string> = {
  NEW: 'New',
  PROCESSED: 'Processed',
  ARCHIVED: 'Archived',
};

export const SYNC_LABEL: Record<SyncStatus, string> = {
  PENDING: 'Sending',
  SYNCED: 'Sent',
  FAILED: 'Failed',
  SKIPPED: 'Not set up',
};

export const StatusBadge = ({ s }: { s: LeadStatus }) => (
  <Badge tone={s === 'NEW' ? 'blue' : s === 'PROCESSED' ? 'green' : 'gray'}>{STATUS_LABEL[s]}</Badge>
);

/** May this lead get promotional email? */
export const EmailBadge = ({ l }: { l: Pick<LeadRow, 'email' | 'marketingConsent' | 'unsubscribed'> }) =>
  !l.email ? (
    <Badge>No email</Badge>
  ) : l.unsubscribed ? (
    <Badge tone="red">Unsubscribed</Badge>
  ) : l.marketingConsent ? (
    <Badge tone="green">Can email</Badge>
  ) : (
    <Badge>No consent</Badge>
  );

export const SyncBadge = ({ s }: { s: SyncStatus }) => (
  <Badge tone={s === 'SYNCED' ? 'green' : s === 'FAILED' ? 'red' : 'gray'}>{SYNC_LABEL[s]}</Badge>
);
