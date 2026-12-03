import { z } from 'zod';

// Server-only env. Read at runtime by src/proxy.ts (not baked into the browser JS),
// so one Docker image works for staging and production: change API_URL, restart.
// URL.canParse first: zod still runs this check after z.url() fails
const isOrigin = (v: string) => URL.canParse(v) && new URL(v).origin === v;

const schema = z.object({
  // Backend origin only, e.g. https://api.example.com — no path, no trailing slash
  API_URL: z.url().refine(isOrigin, 'Use the origin only (no path, no trailing slash)'),
});

export function parseEnv(input: Record<string, string | undefined>) {
  const parsed = schema.safeParse({ API_URL: input.API_URL });
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ');
    throw new Error(`Bad env (.env.local or host settings): ${issues}`);
  }
  return parsed.data;
}

let cached: z.infer<typeof schema> | undefined;
export const serverEnv = () => (cached ??= parseEnv(process.env));
