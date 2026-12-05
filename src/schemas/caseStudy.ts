// Rules from exprovia-core-backend src/validators/content.validator.ts (createCaseStudySchema).
// Backend is the source of truth: change it there first, then here, on the same day.
import { z } from 'zod';
import { checkSeo, optionalHttpUrl, seoBodyOrNull, seoDraft, slugField } from './common';

export const MAX_METRICS = 12;

export const caseStudyForm = z
  .object({
    slug: slugField,
    clientName: z.string().trim().min(1, 'Enter the client’s name').max(255, 'At most 255 characters'),
    title: z.string().trim().min(2, 'Title needs at least 2 letters').max(255, 'Title is too long'),
    summary: z.string().trim().min(10, 'Write at least 10 characters').max(1000, 'At most 1000 characters'),
    fullContentHtml: z.string().trim().max(200_000, 'Content is too long'), // may be empty
    coverImage: optionalHttpUrl,
    metrics: z
      .array(
        z.object({
          label: z.string().trim().min(1, 'Enter a label').max(80, 'At most 80 characters'),
          value: z.string().trim().min(1, 'Enter a value').max(40, 'At most 40 characters'),
        }),
      )
      .max(MAX_METRICS, `At most ${MAX_METRICS} results`),
    customSeo: z.boolean(), // off = the website builds Google text from the title and summary
    seoMetadata: seoDraft,
  })
  .superRefine(checkSeo);
export type CaseStudyForm = z.infer<typeof caseStudyForm>;

// Form → API body. The switch is not sent: it decides whether seoMetadata is the SEO or null.
export const toCaseStudyBody = ({ customSeo, seoMetadata, ...v }: CaseStudyForm) => ({
  ...v,
  coverImage: v.coverImage || null,
  seoMetadata: seoBodyOrNull(customSeo, seoMetadata),
});
