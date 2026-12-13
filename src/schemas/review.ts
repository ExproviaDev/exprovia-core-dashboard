// Rules from exprovia-core-backend src/validators/review.validator.ts
import { z } from 'zod';
import { colorField } from './solution';

/** The colour behind the initial when none is picked (the website's purple) */
export const DEFAULT_REVIEW_COLOR = '#5B3DF5';

/** The photo or logo: an https:// link (Cloudinary) or a /path on the site */
export const AVATAR_RE = /^(\/(?!\/)\S*|https:\/\/\S+)$/;

const text = (max: number) => z.string().trim().min(1, 'Fill this in').max(max, `At most ${max} characters`);

export const reviewForm = z
  .object({
    name: text(120),
    /** the Work item it is about; '' = none */
    workId: z.string(),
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
    /** #RRGGBB behind the initial; '' = Auto (by its place in the list) */
    color: colorField,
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
  workId: v.workId || null,
  avatarUrl: v.avatarUrl || null,
  color: v.color.toUpperCase() || null,
});
