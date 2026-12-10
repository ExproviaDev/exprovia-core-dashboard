// Rules from exprovia-core-backend src/validators/solution.validator.ts
import { z } from 'zod';
import { optionalLucideIconField } from './common';

/** The old kind of icon, a Cloudinary SVG link: still shown in the lists until a Lucide icon is picked */
export const CLOUDINARY_SVG_RE = /^https:\/\/res\.cloudinary\.com\/[^\s?#]+\.svg$/;

/** Group ids, anchors and page slugs: "industry", "ecommerce-retail" */
// same rule as the backend: a letter first, single hyphens, no hyphen at the end
const SLUG_RE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const SLUG_MSG = 'Use lowercase letters, numbers and single hyphens, starting with a letter';
const slug = (max: number) =>
  z.string().trim().min(2, 'Needs at least 2 characters').max(max).regex(SLUG_RE, SLUG_MSG);
const text = (max: number) => z.string().trim().min(1, 'Fill this in').max(max, `At most ${max} characters`);
const optionalText = (max: number) => z.string().trim().max(max, `At most ${max} characters`);

/** The colour of a group or page: '' = Auto (by its place: purple, orange, green, purple …) */
export const colorField = z
  .string()
  .trim()
  .refine((v) => v === '' || /^#[0-9a-fA-F]{6}$/.test(v), 'Pick a color, or type one like #5B3DF5');

export const SOLUTION_SECTION_KEYS = ['challenges', 'capabilities', 'process', 'results', 'faqs'] as const;
export type SolutionSectionKey = (typeof SOLUTION_SECTION_KEYS)[number];

// ───────── Group drawer ─────────

export const groupForm = z
  .object({
    label: text(100),
    slug: slug(100),
    anchor: z.union([z.literal(''), slug(100)]),
    title: text(255),
    intro: text(5000),
    icon: optionalLucideIconField,
    color: colorField,
    statLabel: optionalText(100),
    badge: optionalText(100),
    allSites: z.boolean(),
    siteIds: z.array(z.string()),
  })
  .refine((v) => v.allSites || v.siteIds.length > 0, {
    path: ['siteIds'],
    message: 'Tick at least one website, or pick Every website',
  });
export type GroupForm = z.infer<typeof groupForm>;

/** Form → API body: '' becomes null for the optional fields */
export const toGroupBody = ({ allSites: _a, siteIds: _s, ...v }: GroupForm) => ({
  ...v,
  anchor: v.anchor || null,
  icon: v.icon || null,
  color: v.color.toUpperCase() || null,
  statLabel: v.statLabel || null,
  badge: v.badge || null,
});

// ───────── New solution ─────────

export const newSolutionForm = z.object({
  name: text(255),
  slug: slug(255),
  groupId: z.string().uuid('Pick a group'),
  summary: text(5000),
  heroHeading: text(255),
  heroIntro: text(5000),
  ctaHeading: text(255),
  ctaText: text(5000),
});
export type NewSolutionForm = z.infer<typeof newSolutionForm>;
