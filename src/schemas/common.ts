// Rules from exprovia-core-backend src/validators/common.validator.ts
import { z } from 'zod';

export const slugField = z
  .string()
  .trim()
  .min(2, 'Needs at least 2 characters')
  .max(255, 'Too long')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens');

export const originField = z
  .string()
  .trim()
  .toLowerCase() // browser Origin is always lowercase
  .refine(
    (v) => /^https?:\/\/[^/\s]+$/.test(v),
    'Must look like https://example.com (no path, no slash at the end)',
  );

/** "My Cloud Site!" → "my-cloud-site": a slug suggestion from a name */
export const slugify = (v: string, max = 100) =>
  v
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
