// Rules from exprovia-core-backend src/validators/admin.validator.ts (createUserSchema, updateUserSchema)
import { z } from 'zod';

export const ROLES = ['SUPER_ADMIN', 'CONTENT_WRITER', 'LEAD_MANAGER', 'HR'] as const;

export const userForm = z.object({
  email: z.string().trim().min(1, 'Enter an email').email('This email does not look right'),
  name: z.string().trim().min(2, 'Name needs at least 2 letters').max(255, 'Name is too long'),
  role: z.enum(ROLES, 'Pick a role'),
  isActive: z.boolean(),
  // on edit, empty = keep the current password
  password: z.union([
    z.literal(''),
    z.string().min(10, 'Password needs at least 10 characters').max(200, 'Password is too long'),
  ]),
});
export type UserForm = z.infer<typeof userForm>;

// on create a password is required
export const newUserForm = userForm.refine((v) => v.password !== '', {
  path: ['password'],
  message: 'Enter a password (or press Generate)',
});

export const toCreateUserBody = ({ email, name, role, password }: UserForm) => ({
  email,
  name,
  role,
  password,
});

export const toUpdateUserBody = (v: Partial<UserForm>) => {
  const { email: _email, password, ...rest } = v; // email cannot be changed
  return password ? { ...rest, password } : rest;
};

// No look-alike characters (0/O, 1/l/I), so it is easy to read out or type
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

/** Random 14-character password from the browser's secure random generator */
export function generatePassword(length = 14) {
  const bytes = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}
