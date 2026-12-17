'use client';

import { canSee, ROLE_LABEL, type Role } from '@/auth/nav';
import { useMe } from '@/auth/useMe';
import { Icon } from '@/components/AppShell';
import { Badge } from '@/components/ui';
import Link from 'next/link';

// What each role will manage. More pages arrive in the next tickets.
// href = the page is ready; no href = "Coming soon"
const AREAS: { title: string; text: string; icon: string; tint: string; roles: Role[]; href?: string }[] = [
  {
    title: 'Websites',
    text: 'All Exprovia websites, their keys and who may use them.',
    icon: 'M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18M12 3a9 9 0 1 1 0 18a9 9 0 0 1 0-18',
    tint: 'bg-accent-soft text-accent',
    roles: [],
    href: '/sites',
  },
  {
    title: 'Services & pages',
    text: 'Write and update services, solutions, case studies and articles.',
    icon: 'M4 5h16M4 10h16M4 15h10M4 20h7',
    tint: 'bg-success-soft text-success',
    roles: ['CONTENT_WRITER'],
    href: '/services',
  },
  {
    title: 'Leads',
    text: 'See who contacted you from any website, in one list.',
    icon: 'M4 6h16v12H4zM4 7l8 6l8-6',
    tint: 'bg-warning-soft text-warning',
    roles: ['LEAD_MANAGER'],
    href: '/leads',
  },
  {
    title: 'Careers',
    text: 'Post jobs and departments for the careers page.',
    icon: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
    tint: 'bg-accent-soft text-accent',
    roles: ['HR'],
    href: '/careers',
  },
  {
    title: 'Team',
    text: 'Invite people and choose what each person may change.',
    icon: 'M16 19a4 4 0 0 0-8 0M12 12a3 3 0 1 0 0-6a3 3 0 0 0 0 6M20 19a3 3 0 0 0-3-3M4 19a3 3 0 0 1 3-3',
    tint: 'bg-primary/25 text-ink',
    roles: [],
    href: '/users',
  },
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function HomePage() {
  // AppShell only renders this page once the user is loaded
  const { data: me } = useMe();
  if (!me) return null;
  const firstName = me.name.split(/\s+/)[0];
  const areas = AREAS.filter((a) => canSee(me.role, a.roles));

  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <Badge tone="blue">{ROLE_LABEL[me.role]}</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {greeting()}, {firstName} <span aria-hidden>👋</span>
        </h1>
        <p className="max-w-xl text-ink-soft">
          This is your Exprovia dashboard. Everything you change here shows on the websites, no coding needed.
        </p>
      </section>

      <section aria-labelledby="areas" className="space-y-4">
        <h2 id="areas" className="text-sm font-semibold tracking-wide text-ink-faint uppercase">
          What you can manage
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {areas.map((a) => (
            <li key={a.title}>
              <AreaCard area={a} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function AreaCard({ area: a }: { area: (typeof AREAS)[number] }) {
  const body = (
    <>
      <div className="mb-4 flex items-start justify-between">
        <span
          className={`inline-flex size-11 items-center justify-center rounded-2xl transition group-hover:scale-110 ${a.tint}`}
        >
          <Icon d={a.icon} />
        </span>
        {a.href ? <Badge tone="green">Open →</Badge> : <Badge>Coming soon</Badge>}
      </div>
      <h3 className="text-lg font-bold text-ink">{a.title}</h3>
      <p className="mt-1 text-sm text-ink-soft">{a.text}</p>
    </>
  );
  const box =
    'group block h-full rounded-3xl border border-line bg-surface p-5 shadow-sm transition duration-200';
  return a.href ? (
    <Link
      href={a.href}
      className={`${box} hover:-translate-y-1 hover:border-accent/30 hover:shadow-xl hover:shadow-accent/10 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none`}
    >
      {body}
    </Link>
  ) : (
    <div className={`${box} opacity-80`}>{body}</div>
  );
}
