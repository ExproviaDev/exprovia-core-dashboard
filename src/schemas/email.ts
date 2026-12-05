// Rules from exprovia-core-backend src/validators/email.validator.ts (templateSchema)
import { z } from 'zod';

/** The words a template may use, in {{ }} */
export const PLACEHOLDERS = ['firstName', 'name', 'company', 'site'] as const;
export const PLACEHOLDER_HELP: Record<(typeof PLACEHOLDERS)[number], string> = {
  firstName: 'first name, e.g. Mina',
  name: 'full name',
  company: 'company (empty if they did not give one)',
  site: 'the website they came from',
};

const knownWords = (v: string) =>
  [...v.matchAll(/\{\{\s*([a-zA-Z]+)\s*\}\}/g)].every((m) =>
    (PLACEHOLDERS as readonly string[]).includes(m[1]!),
  );
const wordsMessage = `Only these can go in {{ }}: ${PLACEHOLDERS.join(', ')}`;

const text = (min: number, max: number, minMessage = 'Fill this in') =>
  z.string().trim().min(min, minMessage).max(max, `At most ${max} characters`);

export const templateForm = z
  .object({
    name: text(1, 120),
    subject: text(1, 200).refine(knownWords, wordsMessage),
    preheader: z.string().trim().max(200, 'At most 200 characters').refine(knownWords, wordsMessage),
    heading: text(1, 200).refine(knownWords, wordsMessage),
    body: text(1, 10_000).refine(knownWords, wordsMessage),
    ctaLabel: z.string().trim().max(60, 'At most 60 characters'),
    ctaHref: z
      .string()
      .trim()
      .max(2000, 'At most 2000 characters')
      .refine((v) => !v || /^https:\/\/\S+$/i.test(v), 'Use a full https:// link'),
    footerAddress: text(5, 500, 'Write the company postal address (at least 5 characters)'),
  })
  .superRefine((v, ctx) => {
    if (v.ctaLabel && !v.ctaHref)
      ctx.addIssue({ code: 'custom', path: ['ctaHref'], message: 'Add the link' });
    if (v.ctaHref && !v.ctaLabel)
      ctx.addIssue({ code: 'custom', path: ['ctaLabel'], message: 'Add the button text' });
  });
export type TemplateForm = z.infer<typeof templateForm>;

export const emptyTemplate: TemplateForm = {
  name: '',
  subject: '',
  preheader: '',
  heading: 'Hi {{firstName}},',
  body: '',
  ctaLabel: '',
  ctaHref: '',
  footerAddress: '',
};

/** API (nulls) → form (empty boxes) */
export const toTemplateForm = (t: Record<keyof TemplateForm, string | null>): TemplateForm =>
  Object.fromEntries(
    Object.keys(emptyTemplate).map((k) => [k, t[k as keyof TemplateForm] ?? '']),
  ) as TemplateForm;

export const RECIPIENT_STATUS = [
  'QUEUED',
  'SENT',
  'DELIVERED',
  'BOUNCED',
  'COMPLAINED',
  'FAILED',
  'SKIPPED',
] as const;
export type RecipientStatus = (typeof RECIPIENT_STATUS)[number];

export const RECIPIENT_LABEL: Record<RecipientStatus, string> = {
  QUEUED: 'Waiting',
  SENT: 'Sent',
  DELIVERED: 'Delivered',
  BOUNCED: 'Bounced',
  COMPLAINED: 'Marked as spam',
  FAILED: 'Failed',
  SKIPPED: 'Skipped',
};

export const RECIPIENT_HELP: Record<RecipientStatus, string> = {
  QUEUED: 'Not sent yet',
  SENT: 'Resend took it; waiting to hear it arrived',
  DELIVERED: 'It reached their inbox',
  BOUNCED: 'The address does not work; it gets no more email',
  COMPLAINED: 'They marked it as spam; they get no more email',
  FAILED: 'Not sent: see the reason, then Retry',
  SKIPPED: 'They unsubscribed before it went out',
};
