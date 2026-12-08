'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { safeNext } from '@/auth/nav';
import { useMe } from '@/auth/useMe';
import { Button, Field, inputClass, PasswordInput } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { loginForm, type LoginForm as Values } from '@/schemas/login';

/** A small icon inside the left edge of an input */
function InputIcon({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-5 -translate-y-1/2 text-ink-faint"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}

const MAIL = 'M4 6h16v12H4zM4 7l8 6l8-6';
const LOCK = 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3';

export function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const qc = useQueryClient();
  const me = useMe();
  const form = useForm<Values>({
    resolver: zodResolver(loginForm),
    defaultValues: { email: '', password: '' },
  });
  const { errors } = form.formState;

  // Already signed in (e.g. opened /login from a bookmark) → go straight in
  useEffect(() => {
    if (me.data) router.replace(next);
  }, [me.data, router, next]);

  const login = useMutation({
    mutationFn: (v: Values) => api.post('/auth/login', v),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['me'] });
      router.replace(next);
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'INVALID_CREDENTIALS') {
        form.setError('password', { message: 'Email or password is wrong. Please try again.' });
        form.setFocus('password');
      } else {
        showApiError(err, form.setError);
      }
    },
  });

  return (
    <form noValidate onSubmit={form.handleSubmit((v) => login.mutate(v))} className="space-y-5">
      <Field label="Email" error={errors.email?.message}>
        {(id, describedBy) => (
          <div className="relative">
            <InputIcon d={MAIL} />
            <input
              id={id}
              type="email"
              autoComplete="username"
              placeholder="you@company.com"
              className={`${inputClass} min-h-12! pl-11`}
              aria-invalid={!!errors.email}
              aria-describedby={describedBy}
              {...form.register('email')}
            />
          </div>
        )}
      </Field>
      <Field label="Password" error={errors.password?.message}>
        {(id, describedBy) => (
          <div className="relative">
            <InputIcon d={LOCK} />
            <PasswordInput
              id={id}
              className="min-h-12! pl-11"
              autoComplete="current-password"
              placeholder="Your password"
              aria-invalid={!!errors.password}
              aria-describedby={describedBy}
              {...form.register('password')}
            />
          </div>
        )}
      </Field>
      <Button
        type="submit"
        variant="primary"
        loading={login.isPending}
        className="min-h-12! w-full text-base"
      >
        {login.isPending ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  );
}
