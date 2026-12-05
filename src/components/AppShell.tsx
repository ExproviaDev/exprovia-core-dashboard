'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { canSee, NAV, navFor, ROLE_LABEL, type Me } from '@/auth/nav';
import { useMe } from '@/auth/useMe';
import { api, ApiError } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { BrandBackdrop } from './BrandBackdrop';
import { Button, Spinner } from './ui';

const HOME_ICON = 'M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1v-7.5Z';
const LOGOUT_ICON = 'M15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3M10 16l-4-4 4-4M6 12h10';

export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const qc = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [menuOpen, setMenuOpen] = useState(false);
  const next = encodeURIComponent(pathname + (search ? `?${search}` : ''));

  const unauthenticated = me.error instanceof ApiError && me.error.status === 401;
  const item = navFor(pathname);
  const forbidden = !!me.data && !!item && !canSee(me.data.role, item.roles);

  // Any request that gets 401 (session expired, user disabled) → back to login
  useEffect(() => {
    const onExpired = () => {
      qc.clear();
      router.replace(`/login?next=${next}`);
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, [qc, router, next]);

  useEffect(() => {
    if (unauthenticated) router.replace(`/login?next=${next}`);
    else if (forbidden) router.replace('/'); // page outside the user's role → home
  }, [unauthenticated, forbidden, router, next]);

  const logout = useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSuccess: () => {
      qc.clear();
      router.replace('/login');
    },
    onError: (e) => showApiError(e),
  });

  if (me.isPending || unauthenticated || forbidden) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4">
        <Spinner />
        <p className="text-sm text-ink-soft">Loading your dashboard…</p>
      </div>
    );
  }

  if (me.isError) {
    return (
      <div className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden p-4">
        <BrandBackdrop />
        <div
          role="alert"
          className="w-full max-w-md space-y-4 rounded-3xl border border-line bg-surface p-8 text-center shadow-xl"
        >
          <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-danger-soft text-danger">
            <Icon d="M12 8v5m0 3h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
          </span>
          <div className="space-y-1">
            <h1 className="text-lg font-bold text-ink">Can&apos;t reach the server</h1>
            <p className="text-sm text-ink-soft">{me.error.message}</p>
          </div>
          <Button variant="primary" loading={me.isFetching} onClick={() => me.refetch()}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const links = NAV.filter((n) => canSee(me.data.role, n.roles));
  const close = () => setMenuOpen(false);

  const nav = (
    <nav aria-label="Main" className="flex flex-col gap-1">
      <NavLink href="/" icon={HOME_ICON} active={pathname === '/'} onClick={close}>
        Home
      </NavLink>
      {links.map((n) => (
        <NavLink key={n.href} href={n.href} icon={n.icon} active={item?.href === n.href} onClick={close}>
          {n.label}
        </NavLink>
      ))}
    </nav>
  );

  const account = (
    <div className="space-y-3 rounded-2xl border border-line bg-canvas/60 p-3">
      <UserBadge me={me.data} />
      <Button variant="default" loading={logout.isPending} onClick={() => logout.mutate()} className="w-full">
        {!logout.isPending && <Icon d={LOGOUT_ICON} />}
        Sign out
      </Button>
    </div>
  );

  return (
    <div className="relative isolate min-h-dvh overflow-x-clip md:flex">
      <BrandBackdrop />

      {/* Phone / small screen: top bar + drop-down menu */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/" onClick={close} aria-label="Home">
            <Image src="/logo.png" alt="Exprovia" width={500} height={147} priority className="h-8 w-auto" />
          </Link>
          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
            className="rounded-lg p-2 text-ink transition hover:bg-ink/5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
          >
            <Icon d={menuOpen ? 'M6 6l12 12M18 6 6 18' : 'M4 7h16M4 12h16M4 17h16'} size="size-6" />
          </button>
        </div>
        {menuOpen && (
          <div id="mobile-menu" className="space-y-4 border-t border-line px-4 pt-3 pb-4">
            {nav}
            {account}
          </div>
        )}
      </header>

      {/* Desktop: sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-r border-line bg-surface/80 p-4 backdrop-blur md:flex">
        <Link href="/" aria-label="Home" className="px-2 pt-2">
          <Image src="/logo.png" alt="Exprovia" width={500} height={147} priority className="h-9 w-auto" />
        </Link>
        <div className="flex-1 overflow-y-auto">{nav}</div>
        {account}
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 md:px-10 md:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}

function UserBadge({ me }: { me: Me }) {
  const initials = me.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-bold text-on-primary">
        {initials || '?'}
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-ink" title={me.name}>
          {me.name}
        </p>
        <p className="truncate text-xs text-ink-soft">{ROLE_LABEL[me.role]}</p>
      </div>
    </div>
  );
}

function NavLink({
  href,
  icon,
  active,
  onClick,
  children,
}: {
  href: string;
  icon: string;
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.9375rem] font-semibold transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
        active ? 'bg-accent-soft text-accent' : 'text-ink-soft hover:bg-ink/5 hover:text-ink'
      }`}
    >
      <span className="transition group-hover:scale-110">
        <Icon d={icon} />
      </span>
      {children}
    </Link>
  );
}

export function Icon({ d, size = 'size-5' }: { d: string; size?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={size}
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}
