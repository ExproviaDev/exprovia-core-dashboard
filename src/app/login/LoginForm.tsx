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
              className={`${inputClass} pr-16`}
              aria-invalid={!!errors.password}
              aria-describedby={describedBy}
              {...form.register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-pressed={showPassword}
              className="absolute inset-y-1 right-1 rounded-lg px-3 text-xs font-semibold text-accent transition hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
            >
              {showPassword ? 'Hide' : 'Show'}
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
