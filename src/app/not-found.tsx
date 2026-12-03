import Image from 'next/image';
import Link from 'next/link';
import { BrandBackdrop } from '@/components/BrandBackdrop';

export default function NotFound() {
  return (
    <div className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 text-center">
      <BrandBackdrop />
      <Image src="/logo.png" alt="Exprovia" width={500} height={147} className="mb-10 h-10 w-auto" />
      <p className="bg-linear-to-r from-accent to-success bg-clip-text text-7xl font-semibold text-transparent">
        404
      </p>
      <h1 className="mt-4 text-2xl font-semibold text-ink">Page not found</h1>
      <p className="mt-2 max-w-sm text-ink-soft">
        This page does not exist or was moved. Check the address, or go back to the dashboard.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 font-semibold text-on-primary shadow-lg shadow-primary-strong/40 transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        Go to dashboard
      </Link>
    </div>
  );
}
