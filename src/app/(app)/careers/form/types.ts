import type { JobQuestion } from '../types';

export const FIELD_NAMES = [
  'fullName',
  'email',
  'phone',
  'location',
  'linkedinUrl',
  'portfolioUrl',
  'coverLetter',
] as const;
export type FormFieldName = (typeof FIELD_NAMES)[number];

/** fullName and email: always on and required (the backend refuses anything else) */
export const LOCKED_FIELDS: readonly FormFieldName[] = ['fullName', 'email'];

/** The most each field's limit may be: the API never takes a longer answer */
export const FIELD_MAX: Record<FormFieldName, number> = {
  fullName: 255,
  email: 254,
  phone: 30,
  location: 255,
  linkedinUrl: 500,
  portfolioUrl: 500,
  coverLetter: 5000,
};

/** What each field is, in plain words, beside its own label */
export const FIELD_WHAT: Record<FormFieldName, string> = {
  fullName: 'Full name',
  email: 'Email',
  phone: 'Phone',
  location: 'Location',
  linkedinUrl: 'LinkedIn link',
  portfolioUrl: 'Portfolio link',
  coverLetter: 'Cover letter',
};

export type FormField = {
  name: FormFieldName;
  label: string;
  placeholder: string;
  required: boolean;
  enabled: boolean;
  maxLength: number;
};

export type ConsentVersion = { id: string; version: number; text: string; createdAt: string };

/** GET /careers/form/:siteId */
export type CareerFormData = Record<string, unknown> & {
  saved: boolean;
  cvLabel: string;
  cvHint: string;
  successTitle: string;
  successText: string;
  openApplications: boolean;
  /** who hears about a new application; the website never gets it */
  hiringEmail: string | null;
  cv: { required: true; maxBytes: number; types: string[] };
  fields: FormField[];
  questions: JobQuestion[];
  consent: ConsentVersion | null;
  consentHistory: ConsentVersion[];
};
