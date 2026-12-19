// The shapes of the backend's /admin/careers/* answers (exprovia-core-backend src/routes/admin/careerJobs.route.ts)
import type { Place } from '@/components/PlaceFields';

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

// the lists of the backend's career.validator.ts (JOB_LEVELS, SALARY_CURRENCIES)
export const LEVELS = ['Entry level', 'Junior', 'Mid-level', 'Senior', 'Lead', 'Manager', 'Director'].map(
  (v) => ({ value: v, label: v }),
);

export const CURRENCIES = [
  { value: 'USD', label: 'USD – US dollar' },
  { value: 'EUR', label: 'EUR – Euro' },
  { value: 'GBP', label: 'GBP – British pound' },
  { value: 'BDT', label: 'BDT – Bangladeshi taka' },
  { value: 'INR', label: 'INR – Indian rupee' },
  { value: 'CAD', label: 'CAD – Canadian dollar' },
  { value: 'AUD', label: 'AUD – Australian dollar' },
  { value: 'AED', label: 'AED – UAE dirham' },
  { value: 'SAR', label: 'SAR – Saudi riyal' },
  { value: 'SGD', label: 'SGD – Singapore dollar' },
  { value: 'PKR', label: 'PKR – Pakistani rupee' },
  { value: 'MYR', label: 'MYR – Malaysian ringgit' },
  { value: 'CHF', label: 'CHF – Swiss franc' },
  { value: 'SEK', label: 'SEK – Swedish krona' },
  { value: 'JPY', label: 'JPY – Japanese yen' },
] as const;

// the list of the backend's lib/timeZones.ts; two offsets: winter / summer time.
// keywords: what else people search by (countries, cities, short names)
export const TIME_ZONES = [
  { value: 'Pacific/Honolulu', label: 'Hawaii Time, UTC-10', keywords: 'HST USA' },
  { value: 'America/Anchorage', label: 'Alaska Time, UTC-9/-8', keywords: 'AKST USA' },
  {
    value: 'America/Los_Angeles',
    label: 'US Pacific Time, UTC-8/-7',
    keywords: 'PST PDT PT USA America California Seattle Vancouver Canada',
  },
  {
    value: 'America/Denver',
    label: 'US Mountain Time, UTC-7/-6',
    keywords: 'MST MDT MT USA America Calgary Canada',
  },
  {
    value: 'America/Chicago',
    label: 'US Central Time, UTC-6/-5',
    keywords: 'CST CDT CT USA America Texas Austin Dallas Houston Mexico',
  },
  {
    value: 'America/New_York',
    label: 'US Eastern Time, UTC-5/-4',
    keywords: 'EST EDT ET USA America Boston Miami Washington Toronto Canada',
  },
  { value: 'America/Halifax', label: 'Atlantic Time, UTC-4/-3', keywords: 'AST Canada' },
  { value: 'America/Sao_Paulo', label: 'Brazil Time, UTC-3', keywords: 'BRT Argentina Buenos Aires' },
  { value: 'UTC', label: 'UTC', keywords: 'GMT Greenwich' },
  {
    value: 'Europe/London',
    label: 'UK Time, UTC+0/+1',
    keywords: 'GMT BST United Kingdom Britain England Ireland Dublin Portugal Lisbon',
  },
  {
    value: 'Europe/Paris',
    label: 'Central European Time, UTC+1/+2',
    keywords:
      'CET CEST France Germany Berlin Spain Madrid Italy Rome Netherlands Amsterdam Belgium Switzerland Austria Poland Warsaw Sweden Stockholm Norway Denmark',
  },
  { value: 'Africa/Lagos', label: 'West Africa Time, UTC+1', keywords: 'WAT Nigeria' },
  {
    value: 'Europe/Athens',
    label: 'Eastern European Time, UTC+2/+3',
    keywords: 'EET EEST Greece Finland Helsinki Romania Ukraine Kyiv',
  },
  { value: 'Africa/Cairo', label: 'Egypt Time, UTC+2/+3', keywords: 'EET' },
  { value: 'Africa/Johannesburg', label: 'South Africa Time, UTC+2', keywords: 'SAST' },
  {
    value: 'Africa/Nairobi',
    label: 'East Africa Time, UTC+3',
    keywords: 'EAT Kenya Ethiopia Tanzania Uganda',
  },
  { value: 'Asia/Riyadh', label: 'Saudi Arabia Time, UTC+3', keywords: 'AST KSA Qatar Kuwait Bahrain Iraq' },
  { value: 'Europe/Istanbul', label: 'Turkey Time, UTC+3', keywords: 'TRT Türkiye' },
  { value: 'Asia/Dubai', label: 'Gulf Time, UTC+4', keywords: 'GST UAE United Arab Emirates Oman' },
  { value: 'Asia/Karachi', label: 'Pakistan Time, UTC+5', keywords: 'PKT Lahore Islamabad' },
  {
    value: 'Asia/Kolkata',
    label: 'India Time, UTC+5:30',
    keywords: 'IST Delhi Mumbai Bangalore Calcutta Sri Lanka Colombo',
  },
  { value: 'Asia/Kathmandu', label: 'Nepal Time, UTC+5:45', keywords: 'NPT' },
  { value: 'Asia/Dhaka', label: 'Bangladesh Time, UTC+6', keywords: 'BST BDT Bhutan' },
  {
    value: 'Asia/Bangkok',
    label: 'Indochina Time, UTC+7',
    keywords: 'ICT Thailand Vietnam Hanoi Cambodia Jakarta Indonesia',
  },
  { value: 'Asia/Shanghai', label: 'China Time, UTC+8', keywords: 'CST Beijing Hong Kong Taiwan' },
  { value: 'Asia/Singapore', label: 'Singapore Time, UTC+8', keywords: 'SGT Malaysia Kuala Lumpur' },
  { value: 'Asia/Manila', label: 'Philippines Time, UTC+8', keywords: 'PHT PST' },
  { value: 'Asia/Tokyo', label: 'Japan Time, UTC+9', keywords: 'JST' },
  { value: 'Asia/Seoul', label: 'Korea Time, UTC+9', keywords: 'KST' },
  { value: 'Australia/Brisbane', label: 'Brisbane Time, UTC+10', keywords: 'AEST Australia Queensland' },
  {
    value: 'Australia/Sydney',
    label: 'Sydney Time, UTC+10/+11',
    keywords: 'AEST AEDT Australia Melbourne Canberra',
  },
  { value: 'Pacific/Auckland', label: 'New Zealand Time, UTC+12/+13', keywords: 'NZST NZDT Wellington' },
] as const;

export const SALARY_TYPES = [
  { value: 'none', label: 'Not shown' },
  { value: 'amount', label: 'Amount' },
  { value: 'amount_negotiable', label: 'Amount, negotiable' },
  { value: 'negotiable', label: 'Negotiable (no amount)' },
  { value: 'competitive', label: 'Competitive (no amount)' },
] as const;

export const SALARY_UNITS = [
  { value: 'HOUR', label: 'Per hour' },
  { value: 'DAY', label: 'Per day' },
  { value: 'WEEK', label: 'Per week' },
  { value: 'MONTH', label: 'Per month' },
  { value: 'YEAR', label: 'Per year' },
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

/** GET /admin/careers/jobs/:id */
export type JobEditorData = {
  id: string;
  slug: string;
  title: string;
  departmentId: string;
  summary: string;
  /** made by the server from workplace, place, remoteCountries and timeZone */
  location: string;
  workplace: string;
  employment: string;
  level: string;
  experience: string;
  salaryType: (typeof SALARY_TYPES)[number]['value'];
  /** made by the server from salaryType and the four baseSalary fields */
  salary: string | null;
  baseSalaryCurrency: string | null;
  baseSalaryMin: number | null;
  baseSalaryMax: number | null;
  baseSalaryUnit: string | null;
  place: Place | null;
  timeZone: string | null;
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
  siteIds: string[];
};
