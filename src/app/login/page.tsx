import type { Metadata } from 'next';
import Image from 'next/image';
import { Suspense } from 'react';
import { BrandBackdrop } from '@/components/BrandBackdrop';
import { Spinner } from '@/components/ui';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Sign in · Exprovia Admin' };

// What the dashboard is for, shown on the brand panel (large screens only)
const FEATURES = [
  {
    title: 'Services & pages',
    text: 'Write services, city pages and case studies once.',
    icon: 'M4 5h16M4 10h16M4 15h10M4 20h7',
    tint: 'bg-accent',
  },
  {
    title: 'Every website',
    text: 'Choose what each website shows, and in what order.',
    icon: 'M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18M12 3a9 9 0 1 1 0 18a9 9 0 0 1 0-18',
    tint: 'bg-success',
  },
  {
    title: 'Leads',
    text: 'See everyone who contacted you, in one list.',
    icon: 'M4 6h16v12H4zM4 7l8 6l8-6',
    tint: 'bg-accent',
  },
  {
    title: 'Always fresh',
    text: 'Websites refresh by themselves after every change.',
    icon: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
    tint: 'bg-success',
  },
];

function FeatureIcon({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Brand panel: large screens only */}
      <aside className="relative isolate hidden overflow-hidden bg-ink px-12 py-14 text-white lg:flex lg:flex-col lg:justify-center xl:px-20">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-32 -right-24 size-[26rem] rounded-full bg-accent/40 blur-3xl" />
          <div className="absolute -bottom-40 -left-24 size-[26rem] rounded-full bg-primary/15 blur-3xl" />
        </div>
        <div className="max-w-md space-y-10">
          <div className="space-y-5">
            <span className="inline-block rounded-2xl bg-white px-5 py-3 shadow-lg">
              <Image
                src="/logo.png"
                alt="Exprovia"
                width={500}
                height={147}
                priority
                className="h-9 w-auto"
              />
            </span>
            <p className="text-sm font-semibold tracking-[0.3em] text-white/70 uppercase">Admin dashboard</p>
            <span aria-hidden className="block h-0.5 w-16 bg-primary" />
          </div>
          <div className="space-y-4">
            <h2 className="text-4xl leading-tight font-bold tracking-tight">
              Write. Publish. <span className="text-primary">Grow.</span>
            </h2>
            <p className="text-base text-white/75">
              One place to manage the content of every Exprovia website, and the people who contact you
              through them.
            </p>
          </div>
          <ul className="space-y-5">
            {FEATURES.map((f) => (
              <li key={f.title} className="flex items-start gap-4">
                <span
                  className={`flex size-12 shrink-0 items-center justify-center rounded-xl text-white shadow-lg ${f.tint}`}
                >
                  <FeatureIcon d={f.icon} />
                </span>
                <span>
                  <span className="block text-base font-bold">{f.title}</span>
                  <span className="block text-sm text-white/70">{f.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Sign-in card */}
      <div className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-10 sm:px-8">
        <BrandBackdrop />
        <main className="w-full max-w-lg">
          <div className="rounded-3xl border border-line bg-surface/95 p-6 shadow-2xl shadow-ink/10 backdrop-blur sm:p-10">
            <div className="mb-8 flex flex-col items-center text-center">
              <Image
                src="/logo.png"
                alt="Exprovia"
                width={500}
                height={147}
                priority
                className="h-11 w-auto"
              />
              <span aria-hidden className="mt-5 block h-0.5 w-12 bg-primary" />
              <h1 className="mt-5 text-3xl font-bold tracking-tight text-ink">Welcome back</h1>
              <p className="mt-1.5 text-base text-ink-soft">Sign in to manage your websites.</p>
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

            <div className="mt-8 flex items-center gap-3 text-xs font-semibold tracking-[0.2em] text-ink-faint uppercase">
              <span className="h-px flex-1 bg-line" />
              Team access only
              <span className="h-px flex-1 bg-line" />
            </div>
            <div className="mt-5 flex items-start gap-3 rounded-2xl bg-accent-soft/60 p-4">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="mt-0.5 size-6 shrink-0 text-accent"
                aria-hidden
              >
                <path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3Z" />
                <path d="m8.5 12 2.5 2.5 4.5-5" />
              </svg>
              <p className="text-sm text-ink-soft">
                <span className="block font-semibold text-ink">For the Exprovia team only.</span>
                Forgot your password or need an account? Ask your Exprovia admin.
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
