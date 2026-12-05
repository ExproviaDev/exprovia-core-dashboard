// Rules from exprovia-core-backend src/validators/content.validator.ts (megaMenuSchema, upsertSectionSchema).
// Backend is the source of truth: change it there first, then here, on the same day.
import { z } from 'zod';

export const SECTION_TYPES = ['HOMEPAGE', 'NAVIGATION'] as const;
export type SectionType = (typeof SECTION_TYPES)[number];
export const MAX_MENU_COLUMNS = 12;
export const MAX_MENU_LINKS = 50;

/** The header menu is NAVIGATION + megaMenu; it gets its own editor instead of raw JSON */
export const isMegaMenu = (s: { sectionType: string; sectionKey: string }) =>
  s.sectionType === 'NAVIGATION' && s.sectionKey === 'megaMenu';

// react-hook-form needs an object at the root, so the columns array is wrapped; the API gets only columns
export const megaMenuForm = z.object({
  columns: z
    .array(
      z.object({
        title: z.string().trim().min(1, 'Enter a column title').max(80, 'At most 80 characters'),
        items: z
          .array(
            z.object({
              label: z.string().trim().min(1, 'Enter the link text').max(80, 'At most 80 characters'),
              slug: z
                .string()
                .trim()
                .startsWith('/', 'Must start with /, e.g. /services/cloud')
                .max(300, 'At most 300 characters'),
            }),
          )
          .max(MAX_MENU_LINKS, `At most ${MAX_MENU_LINKS} links in a column`),
      }),
    )
    .max(MAX_MENU_COLUMNS, `At most ${MAX_MENU_COLUMNS} columns`),
});
export type MegaMenuForm = z.infer<typeof megaMenuForm>;

/** Any other section: its content is JSON written by hand */
export const sectionForm = z.object({
  sectionType: z.enum(SECTION_TYPES, 'Pick a type'),
  sectionKey: z
    .string()
    .trim()
    .regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,99}$/, 'Start with a letter, then letters, numbers, _ or -'),
  content: z.string().refine((s) => {
    try {
      const v = JSON.parse(s);
      return typeof v === 'object' && v !== null;
    } catch {
      return false;
    }
  }, 'Must be JSON: an object {…} or a list […]'),
  displayOrder: z
    .number('Enter a whole number, 0 or more')
    .int('Enter a whole number')
    .min(0, 'Use 0 or more'),
  isActive: z.boolean(),
});
export type SectionForm = z.infer<typeof sectionForm>;

/** Server error path "content.0.items.1.slug" → form field "columns.0.items.1.slug" */
export const menuPath = (apiPath: string) =>
  apiPath.startsWith('content.') ? `columns.${apiPath.slice('content.'.length)}` : apiPath;
