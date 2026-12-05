import { describe, expect, it } from 'vitest';
import { generatePassword, newUserForm, toUpdateUserBody, userForm } from './user';

const ok = {
  email: 'a@b.co',
  name: 'Ann',
  role: 'CONTENT_WRITER' as const,
  isActive: true,
  password: 'longenough1',
};

describe('user form', () => {
  it('accepts a valid user', () => expect(newUserForm.safeParse(ok).success).toBe(true));
  it('rejects a 9 character password', () =>
    expect(userForm.safeParse({ ...ok, password: '123456789' }).success).toBe(false));
  it('needs a password on create', () =>
    expect(newUserForm.safeParse({ ...ok, password: '' }).success).toBe(false));
  it('allows an empty password on edit', () =>
    expect(userForm.safeParse({ ...ok, password: '' }).success).toBe(true));
  it('rejects an unknown role', () =>
    expect(userForm.safeParse({ ...ok, role: 'OWNER' }).success).toBe(false));
});

describe('toUpdateUserBody', () => {
  it('never sends the email, and drops an empty password', () => {
    expect(toUpdateUserBody({ email: 'x@y.z', name: 'New', password: '' })).toEqual({ name: 'New' });
    expect(toUpdateUserBody({ isActive: false, password: 'longenough1' })).toEqual({
      isActive: false,
      password: 'longenough1',
    });
  });
});

describe('generatePassword', () => {
  it('makes a long enough password that passes the form rules', () => {
    const p = generatePassword();
    expect(p).toHaveLength(14);
    expect(p).not.toMatch(/[0O1lI]/);
    expect(userForm.safeParse({ ...ok, password: p }).success).toBe(true);
    expect(generatePassword()).not.toBe(p);
  });
});
