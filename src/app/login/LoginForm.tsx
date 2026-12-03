'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { safeNext } from '@/auth/nav';
import { useMe } from '@/auth/useMe';
import { Button, Field, inputClass } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { loginForm, type LoginForm as Values } from '@/schemas/login';

export function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const qc = useQueryClient();
  const me = useMe();
  const [showPassword, setShowPassword] = useState(false);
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
          <input
            id={id}
            type="email"
            autoComplete="username"
            placeholder="you@company.com"
            className={inputClass}
            aria-invalid={!!errors.email}
            aria-describedby={describedBy}
            {...form.register('email')}
          />
        )}
      </Field>
      <Field label="Password" error={errors.password?.message}>
        {(id, describedBy) => (
          <div className="relative">
            <input
              id={id}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Your password"
              className={`${inputClass} pr-12`}
              aria-invalid={!!errors.password}
              aria-describedby={describedBy}
              {...form.register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              title={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-1 right-1 flex w-10 items-center justify-center rounded-lg text-ink-faint transition-colors hover:bg-accent-soft hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
                aria-hidden
              >
                {/* open eye = password is hidden, click to show; crossed eye = it is shown */}
                <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
                <circle cx="12" cy="12" r="3" />
                {showPassword && <path d="M4 4l16 16" />}
              </svg>
            </button>
          </div>
        )}
      </Field>
      <Button type="submit" variant="primary" loading={login.isPending} className="w-full py-3 text-base">
        {login.isPending ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  );
}
