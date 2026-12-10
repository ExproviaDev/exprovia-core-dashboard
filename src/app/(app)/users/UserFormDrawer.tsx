'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { ROLE_HELP, ROLE_LABEL, type Role } from '@/auth/nav';
import { useMe } from '@/auth/useMe';
import { Button, ConfirmButton, Field, inputClass, PasswordInput, Switch } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { LEAVE_MESSAGE } from '@/lib/useLeaveGuard';
import { pickDirty, showApiError } from '@/lib/formErrors';
import {
  generatePassword,
  newUserForm,
  ROLES,
  toCreateUserBody,
  toUpdateUserBody,
  userForm,
  type UserForm,
} from '@/schemas/user';

export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

/**
 * One panel from the right for both create (user = null) and edit, like LeadDrawer.
 * Native <dialog>: Esc and the backdrop close it, focus stays inside while it is open.
 */
export function UserFormDrawer({ user, onClose }: { user: User | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const hiding = useRef(false);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    hiding.current = false;
    if (!d.open) d.showModal();
    // Next keeps a page we left mounted but hidden (cacheComponents): a modal dialog left
    // open there would block every click on the next page, so close it (as Modal does).
    return () => {
      if (!d.open) return;
      hiding.current = true;
      d.close();
    };
  }, []);

  const me = useMe();
  const qc = useQueryClient();
  const isMe = !!user && user.id === me.data?.id;
  const form = useForm<UserForm>({
    resolver: zodResolver(user ? userForm : newUserForm),
    defaultValues: user
      ? { email: user.email, name: user.name, role: user.role, isActive: user.isActive, password: '' }
      : { email: '', name: '', role: 'CONTENT_WRITER', isActive: true, password: '' },
  });
  const { errors, isDirty, dirtyFields } = form.formState;
  // Esc, a click outside and the × ask first when there are unsaved changes
  const dismiss = () => {
    if (!isDirty || window.confirm(LEAVE_MESSAGE)) onClose();
  };

  const done = (msg: string) => {
    qc.invalidateQueries({ queryKey: ['list', '/users'] });
    if (isMe) qc.invalidateQueries({ queryKey: ['me'] }); // own name changed → sidebar updates
    toast({ tone: 'green', message: msg });
    onClose();
  };

  const save = useMutation({
    mutationFn: (v: UserForm) =>
      user
        ? api.patch(`/users/${user.id}`, toUpdateUserBody(pickDirty(v, dirtyFields)))
        : api.post('/users', toCreateUserBody(v)),
    onSuccess: (_d, v) => done(user ? `${v.name} was updated` : `${v.name} was added. They can sign in now.`),
    onError: (e) => showApiError(e, form.setError, 'email'),
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/users/${user!.id}`),
    onSuccess: () => done(`${user!.name} was deleted`),
    onError: (e) => showApiError(e),
  });

  return (
    <dialog
      ref={ref}
      aria-labelledby="user-form-title"
      onCancel={(e) => {
        // React passes events up its own tree: Esc in the nested "Delete user?" dialog lands
        // here too. Leave that one alone so it closes only the question.
        if (e.target !== ref.current) return;
        e.preventDefault(); // Esc
        dismiss();
      }}
      onClose={(e) => {
        // Chrome closes the dialog on a second Esc even when cancel is prevented
        if (e.target !== ref.current || hiding.current || ref.current?.open) return;
        if (!isDirty || window.confirm(LEAVE_MESSAGE)) onClose();
        else ref.current?.showModal(); // stay: open it again
      }}
      onClick={(e) => {
        if (e.target === ref.current) dismiss(); // backdrop
      }}
      className="my-0 mr-0 ml-auto h-full max-h-none w-full max-w-md border-l border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
    >
      <form noValidate onSubmit={form.handleSubmit((v) => save.mutate(v))} className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-line p-5">
          <h2 id="user-form-title" className="text-lg font-semibold break-words">
            {user ? 'Edit user' : 'Add a new user'}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={dismiss}
            className="rounded-lg p-1.5 text-ink-faint transition hover:bg-canvas hover:text-ink focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              className="size-5"
              aria-hidden
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {isMe && (
            <p className="rounded-xl bg-accent-soft px-3 py-2 text-sm text-accent">
              This is your own account. You can change your name and password, but not your role or status.
            </p>
          )}

          <Field
            label="Email"
            error={errors.email?.message}
            hint={user ? 'The email cannot be changed.' : 'They sign in with this email.'}
          >
            {(id, describedBy) => (
              <input
                id={id}
                type="email"
                autoComplete="off"
                placeholder="name@company.com"
                disabled={!!user}
                className={inputClass}
                aria-invalid={!!errors.email}
                aria-describedby={describedBy}
                {...form.register('email')}
              />
            )}
          </Field>

          <Field label="Full name" error={errors.name?.message}>
            {(id, describedBy) => (
              <input
                id={id}
                autoComplete="off"
                placeholder="e.g. Ann Lee"
                className={inputClass}
                aria-invalid={!!errors.name}
                aria-describedby={describedBy}
                {...form.register('name')}
              />
            )}
          </Field>

          <fieldset className="space-y-2" disabled={isMe}>
            <legend className="mb-1.5 text-sm font-medium text-ink">What can they do?</legend>
            {ROLES.map((r) => (
              <label
                key={r}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 transition-colors hover:bg-canvas has-checked:border-accent has-checked:bg-accent-soft/60 has-disabled:cursor-not-allowed has-disabled:opacity-60"
              >
                <input
                  type="radio"
                  value={r}
                  className="mt-1 size-4 accent-accent"
                  {...form.register('role')}
                />
                <span>
                  <span className="block text-sm font-semibold text-ink">{ROLE_LABEL[r]}</span>
                  <span className="block text-xs text-ink-soft">{ROLE_HELP[r]}</span>
                </span>
              </label>
            ))}
            {errors.role && <p className="text-xs font-medium text-danger">{errors.role.message}</p>}
          </fieldset>

          <Field
            label={user ? 'New password' : 'Password'}
            error={errors.password?.message}
            hint={
              user
                ? 'Leave empty to keep the current password.'
                : 'At least 10 characters. Share it with the person in a safe way.'
            }
          >
            {(id, describedBy) => (
              <div className="flex gap-2">
                <div className="min-w-0 flex-1">
                  <PasswordInput
                    id={id}
                    autoComplete="new-password"
                    aria-invalid={!!errors.password}
                    aria-describedby={describedBy}
                    {...form.register('password')}
                  />
                </div>
                <Button
                  onClick={() =>
                    form.setValue('password', generatePassword(), { shouldDirty: true, shouldValidate: true })
                  }
                >
                  Generate
                </Button>
              </div>
            )}
          </Field>

          {user && (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-line p-3">
              <div>
                <p className="text-sm font-semibold text-ink">Can sign in</p>
                <p className="text-xs text-ink-soft">Turn off to block this person without deleting them.</p>
              </div>
              <Switch label="" aria-label="Can sign in" disabled={isMe} {...form.register('isActive')} />
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-line p-5 sm:flex-row sm:items-center sm:justify-between">
          {/* You cannot delete yourself (the backend refuses too) */}
          {user && !isMe ? (
            <ConfirmButton
              label="Delete user"
              message={`Delete ${user.name} (${user.email})? They will not be able to sign in any more. This cannot be undone.`}
              loading={remove.isPending}
              onConfirm={() => remove.mutate()}
            />
          ) : (
            <span />
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" loading={save.isPending} disabled={!!user && !isDirty}>
              {user ? 'Save changes' : 'Add user'}
            </Button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
