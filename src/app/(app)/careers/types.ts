// The shapes of the backend's /admin/careers/* answers (exprovia-core-backend src/routes/admin/careerJobs.route.ts)

export type JobStatus = 'draft' | 'published' | 'closed' | 'archived';

export const JOB_STATUS_LABEL: Record<JobStatus, string> = {
  draft: 'Draft',
  published: 'Live',
  closed: 'Closed',
  archived: 'Archived',
};

export const WORKPLACES = [
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'on_site', label: 'On-site' },
] as const;

export const EMPLOYMENTS = [
  { value: 'full_time', label: 'Full-time' },
  { value: 'part_time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'internship', label: 'Internship' },
] as const;

export const SALARY_UNITS = [
  { value: 'HOUR', label: 'Per hour' },
  { value: 'DAY', label: 'Per day' },
  { value: 'WEEK', label: 'Per week' },
  { value: 'MONTH', label: 'Per month' },
  { value: 'YEAR', label: 'Per year' },
] as const;

export const QUESTION_TYPES = [
  { value: 'text', label: 'Short answer' },
  { value: 'textarea', label: 'Long answer' },
  { value: 'select', label: 'Dropdown (pick one)' },
  { value: 'radio', label: 'Buttons (pick one)' },
  { value: 'checkbox', label: 'Checkboxes (pick any)' },
  { value: 'url', label: 'Link' },
  { value: 'number', label: 'Number' },
  { value: 'yesno', label: 'Yes or no' },
] as const;

export const TONES = [
  { value: 'p', label: 'Purple (p)' },
  { value: 's', label: 'Green (s)' },
  { value: 't', label: 'Orange (t)' },
] as const;

export type Department = {
  id: string;
  slug: string;
  label: string;
  tone: 'p' | 's' | 't';
  position: number;
  jobCount?: number;
};

export type JobRow = {
  id: string;
  slug: string;
  title: string;
  departmentId: string;
  department: string;
  status: JobStatus;
  urgent: boolean;
  postedAt: string | null;
  closesAt: string | null;
  closedReason: 'manual' | 'expired' | null;
  updatedAt: string;
  siteIds: string[];
};

export type JobQuestion = {
  key: string;
  label: string;
  type: (typeof QUESTION_TYPES)[number]['value'];
  required: boolean;
  maxLength: number | null;
  options: string[];
};

/** GET /admin/careers/jobs/:id */
export type JobEditorData = {
  id: string;
  slug: string;
  title: string;
  departmentId: string;
  summary: string;
  location: string;
  workplace: string;
  employment: string;
  level: string;
  experience: string;
  salary: string | null;
  baseSalaryCurrency: string | null;
  baseSalaryMin: number | null;
  baseSalaryMax: number | null;
  baseSalaryUnit: string | null;
  jobCity: string | null;
  jobRegion: string | null;
  jobCountry: string | null;
  postedAt: string | null;
  closesAt: string | null;
  urgent: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  status: JobStatus;
  publishedAt: string | null;
  closedAt: string | null;
  closedReason: 'manual' | 'expired' | null;
  updatedAt: string;
  about: string[];
  responsibilities: string[];
  requirements: string[];
  niceToHave: string[];
  skills: string[];
  remoteCountries: string[];
  questions: JobQuestion[];
  siteIds: string[];
};
