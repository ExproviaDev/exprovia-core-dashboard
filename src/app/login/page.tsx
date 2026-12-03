import type { Metadata } from 'next';
import Image from 'next/image';
import { Suspense } from 'react';
import { BrandBackdrop } from '@/components/BrandBackdrop';
import { Spinner } from '@/components/ui';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Sign in · Exprovia Admin' };

export default function LoginPage() {
  return (
    <div className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-10">
      <BrandBackdrop />
      <main className="w-full max-w-md">
        <Image
          src="/logo.png"
          alt="Exprovia"
          width={500}
          height={147}
          priority
          className="mx-auto mb-8 h-11 w-auto"
        />
        <div className="rounded-3xl border border-line bg-surface/90 p-6 shadow-2xl shadow-accent/10 backdrop-blur sm:p-8">
          <div className="mb-6 space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">Welcome back</h1>
            <p className="text-sm text-ink-soft">Sign in to manage your websites.</p>
          </div>
          {/* useSearchParams (for ?next=) needs a Suspense boundary */}
          <Suspense
            fallback={
              <div className="flex justify-center py-10">
                <Spinner />
              </div>
            }
          >
            <LoginForm />
          </Suspense>
        </div>
        <p className="mt-6 text-center text-xs text-ink-faint">
          Forgot your password or need an account? Ask your Exprovia admin.
        </p>
      </main>
    </div>
  );
}
