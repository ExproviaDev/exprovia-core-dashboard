// Rules from exprovia-core-backend src/validators/review.validator.ts
import { z } from 'zod';
import { slugField } from './common';

export const REVIEW_TONES = ['p', 's', 't'] as const;
export const TONE_LABEL: Record<(typeof REVIEW_TONES)[number], string> = {
  p: 'Purple',
  s: 'Orange',
  t: 'Green',
};

/** The website's colour for each tone (the backend's TONE_HEX) */
export const TONE_HEX: Record<(typeof REVIEW_TONES)[number], string> = {
  p: '#5B3DF5',
  s: '#E85F2A',
  t: '#0B8F6E',
};

/** The photo or logo: an https:// link (Cloudinary) or a /path on the site */
export const AVATAR_RE = /^(\/(?!\/)\S*|https:\/\/\S+)$/;

const text = (max: number) => z.string().trim().min(1, 'Fill this in').max(max, `At most ${max} characters`);

export const reviewForm = z
  .object({
    name: text(120),
    slug: slugField.max(100, 'At most 100 characters'),
    project: z.string().trim().max(150, 'At most 150 characters'),
    quote: text(2000),
    rating: z.number().int().min(1, 'Pick 1 to 5 stars').max(5, 'Pick 1 to 5 stars'),
    avatarUrl: z
      .string()
      .trim()
      .max(2000, 'Too long')
      .refine(
        (v) => v === '' || AVATAR_RE.test(v),
        'Use an https:// link (Cloudinary) or a /path on the site',
      ),
    tone: z.union([z.literal(''), z.enum(REVIEW_TONES)]),
    allSites: z.boolean(),
    siteIds: z.array(z.string()),
  })
  .refine((v) => v.allSites || v.siteIds.length > 0, {
    path: ['siteIds'],
    message: 'Tick at least one website, or pick Every website',
  });
export type ReviewForm = z.infer<typeof reviewForm>;

/** Form → API body: '' becomes null for the optional fields; the websites are saved apart */
export const toReviewBody = ({ allSites: _a, siteIds: _s, ...v }: ReviewForm) => ({
  ...v,
  project: v.project || null,
  avatarUrl: v.avatarUrl || null,
  tone: v.tone || null,
});
