import { Badge } from '@/components/ui';
import type { ApplicationStatus } from '@/schemas/careerApplication';

// The shapes of the backend's /admin/careers/applications answers
// (exprovia-core-backend src/routes/admin/careerApplications.route.ts and careerTemplates.route.ts)

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  new: 'New',
  reviewing: 'Reviewing',
  interview: 'Interview',
  offer: 'Offer',
  hired: 'Hired',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
};
const TONE: Record<ApplicationStatus, 'gray' | 'green' | 'red' | 'blue'> = {
  new: 'blue',
  reviewing: 'gray',
  interview: 'gray',
  offer: 'green',
  hired: 'green',
  rejected: 'red',
  withdrawn: 'gray',
};
export const StatusBadge = ({ s }: { s: ApplicationStatus }) => (
  <Badge tone={TONE[s]}>{STATUS_LABEL[s]}</Badge>
);

export const OPEN_LABEL = 'Open application';

export type ApplicationRow = {
  id: string;
  reference: string;
  siteId: string;
  siteName: string;
  kind: 'job' | 'open';
  jobId: string | null;
  /** as it was when they applied; null = open application */
  jobTitle: string | null;
  fullName: string;
  email: string;
  status: ApplicationStatus;
  rating: number | null;
  assignedTo: string | null;
  assignedName: string | null;
  createdAt: string;
};

export type ApplicationEvent = {
  id: string;
  at: string;
  /** null: the applicant, the system, or a user deleted since */
  actor: string | null;
  kind: 'created' | 'status' | 'rating' | 'assigned' | 'note' | 'email_sent' | 'cv_downloaded';
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus | null;
  detail: string | null;
};

/** GET /careers/applications/:id */
export type Application = ApplicationRow & {
  phone: string | null;
  location: string | null;
  linkedinUrl: string | null;
  portfolioUrl: string | null;
  coverLetter: string | null;
  consentVersion: number | null;
  consentAt: string | null;
  cv: { name: string; mime: string; size: number };
  candidateNotifiedAt: string | null;
  teamNotifiedAt: string | null;
  answers: { key: string; label: string; type: string; values: string[] }[];
  events: ApplicationEvent[];
  notes: { id: string; author: string | null; body: string; createdAt: string }[];
  emails: {
    id: string;
    template: ApplicationStatus | null;
    to: string;
    subject: string;
    body: string;
    sentBy: string | null;
    sentAt: string;
    /** why it was not sent; null = sent */
    error: string | null;
  }[];
};

/** GET /careers/applications/jobs */
export type ApplicationJob = { jobId: string | null; title: string | null; count: number };
export type Reviewer = { id: string; name: string };

/** GET /careers/applications/:id/email-draft */
export type EmailDraft = {
  template: ApplicationStatus;
  to: string;
  replyTo: string | null;
  subject: string;
  body: string;
};

/** GET /careers/email-templates */
export type EmailTemplate = {
  status: ApplicationStatus;
  subject: string;
  body: string;
  customized: boolean;
  defaults: { subject: string; body: string };
  updatedAt: string | null;
  updatedBy: string | null;
};

export function eventText(e: ApplicationEvent): string {
  switch (e.kind) {
    case 'created':
      return 'Application received';
    case 'status':
      return `Status: ${e.fromStatus ? STATUS_LABEL[e.fromStatus] : '—'} → ${e.toStatus ? STATUS_LABEL[e.toStatus] : '—'}`;
    case 'rating':
      return e.detail === 'Rating removed' ? 'Rating removed' : `Rating: ${e.detail}`;
    case 'assigned':
      return `Reviewer: ${e.detail}`;
    case 'note':
      return 'Added a note';
    case 'email_sent':
      return `Sent an email: ${e.detail}`;
    case 'cv_downloaded':
      return 'Downloaded the CV';
  }
}
