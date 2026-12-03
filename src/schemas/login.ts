// Rules from exprovia-core-backend src/validators/admin.validator.ts (loginSchema)
import { z } from 'zod';

export const loginForm = z.object({
  email: z.string().trim().min(1, 'Enter your email').email('This email does not look right'),
  password: z.string().min(1, 'Enter your password').max(200, 'Password is too long'),
});
export type LoginForm = z.infer<typeof loginForm>;
