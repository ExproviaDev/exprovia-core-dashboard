// Rules from exprovia-core-backend src/validators/service.validator.ts and src/db/schema/services.ts.
// Backend is the source of truth: change it there first, then here, on the same day.
import { z } from 'zod';
import { slugField } from './common';

// ───────── Fixed lists (Postgres enums on the backend) ─────────

/** The icons the website can draw (its serviceIconPaths.ts) */
export const SERVICE_ICONS = [
  'chat',
  'target',
  'connect',
  'calendar',
  'cart',
  'book',
  'users',
  'globe',
  'handoff',
  'shield',
  'chart',
  'spark',
  'form',
  'lock',
  'eye',
  'refresh',
  'mail',
  'search',
  'pen',
  'code',
  'launch',
  'database',
] as const;
export type ServiceIcon = (typeof SERVICE_ICONS)[number];

export const SERVICE_STATUSES = ['draft', 'published', 'archived'] as const;
export type ServiceStatus = (typeof SERVICE_STATUSES)[number];

/** A new main service starts with the brand violet */
export const DEFAULT_CATEGORY_COLOR = '#5B3DF5';

export const MEDIA_TYPES = ['image', 'video'] as const;
export const EXTRA_SECTION_TYPES = ['cards', 'checklist', 'stats', 'comparison', 'text', 'cta'] as const;
export type ExtraSectionType = (typeof EXTRA_SECTION_TYPES)[number];
export const EXTRA_TYPE_LABEL: Record<ExtraSectionType, string> = {
  cards: 'Cards with icons',
  checklist: 'Checklist',
  stats: 'Big numbers',
  comparison: 'Before → after',
  text: 'Paragraphs',
  cta: 'Call to action panel',
};
/** The built-in section an extra section is placed after (the website's sectionKeys) */
export const EXTRA_AFTER = [
  'hero',
  'problems',
  'useCases',
  'features',
  'architecture',
  'integrations',
  'process',
  'engagements',
  'trust',
  'faq',
] as const;
export const SECTION_BACKGROUNDS = ['plain', 'dotted', 'lavender', 'peach'] as const;

// ───────── Links ─────────

/** Same rule as the website and the backend: #anchor, /path or https:// link */
export const HREF_RE = /^(#[A-Za-z][\w-]*|\/(?!\/)\S*|https:\/\/\S+)$/;
export const hrefField = z
  .string()
  .trim()
  .min(1, 'Enter a link')
  .max(500, 'At most 500 characters')
  .regex(HREF_RE, 'Use #section, /page or an https:// link');

// ───────── New service (only what the card needs; the rest is filled in its tabs) ─────────

export const newServiceForm = z.object({
  title: z.string().trim().min(1, 'Enter a name').max(255, 'At most 255 characters'),
  slug: slugField,
  categoryId: z.string().uuid('Pick a main service'),
  shortDescription: z
    .string()
    .trim()
    .min(10, 'Write at least 10 characters')
    .max(500, 'At most 500 characters'),
});
export type NewServiceForm = z.infer<typeof newServiceForm>;

// ───────── Category ─────────

export const categoryForm = z
  .object({
    name: z.string().trim().min(1, 'Enter a name').max(255, 'At most 255 characters'),
    slug: slugField.max(100, 'At most 100 characters'),
    tagline: z.string().trim().min(1, 'Enter a tagline').max(255, 'At most 255 characters'),
    description: z.string().trim().min(1, 'Write the text for /services').max(5000, 'Too long'),
    cardDescription: z.string().trim().min(1, 'Write the text for the home card').max(5000, 'Too long'),
    tags: z.array(z.string().trim().min(1).max(60, 'At most 60 characters')).max(8, 'At most 8 chips'),
    icon: z.enum(SERVICE_ICONS, 'Pick an icon'),
    color: z
      .string()
      .trim()
      .regex(/^#[0-9a-fA-F]{6}$/, 'Pick a color, or type one like #5B3DF5'),
    imageUrl: z
      .string()
      .trim()
      .max(2000, 'At most 2000 characters')
      .regex(/^https:\/\/\S+$/, 'Add the picture as an https:// link'),
    status: z.enum(SERVICE_STATUSES),
    // which websites show it: every one, or only the ticked ones (sent apart, to PUT /service-categories/:id/sites)
    allSites: z.boolean(),
    siteIds: z.array(z.string()),
  })
  .refine((v) => v.allSites || v.siteIds.length > 0, {
    path: ['siteIds'],
    message: 'Tick at least one website, or pick Every website',
  });
export type CategoryForm = z.infer<typeof categoryForm>;

// ───────── Server messages a person can read ─────────

/** zod's own words → plain words (the backend sends zod's default messages for some rules) */
export function friendlyMessage(m: string) {
  if (/^Too small: expected string/.test(m) || m === 'Required') return 'Fill this in';
  if (/^Too small: expected array/.test(m)) return 'Add at least one';
  if (/^Too big: expected string to have <=(\d+)/.test(m))
    return `At most ${m.match(/<=(\d+)/)![1]} characters`;
  if (/^Too big: expected array to have <=(\d+)/.test(m)) return `At most ${m.match(/<=(\d+)/)![1]} items`;
  if (/^Invalid option/.test(m)) return 'Pick one from the list';
  if (/^Invalid input: expected number/.test(m)) return 'Enter a number';
  if (/^Too small: expected number/.test(m)) return 'Must be 1 or more';
  return m;
}

// ───────── Case study panel ─────────

/** What the panel shows for a case study; the same defaults the backend uses for an empty box */
export const caseStudyPanel = (cs: {
  slug: string;
  headline: string;
  summary: string;
  metrics: { value: string; label: string }[];
}) => ({
  proofEnabled: true,
  proofEyebrow: 'Case study',
  proofHeading: cs.headline,
  proofDescription: cs.summary,
  proofPoints: cs.metrics.slice(0, 3).map((m) => `${m.value} ${m.label}`),
  proofLinkLabel: 'Read the case study',
  proofLinkHref: `/case-studies/${cs.slug}`,
});
