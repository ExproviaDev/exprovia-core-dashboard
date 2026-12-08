import { Suspense } from 'react';
import { AppShell } from '@/components/AppShell';
import { Spinner } from '@/components/ui';

// Every page except /login lives in this group: login check first, then sidebar
export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
