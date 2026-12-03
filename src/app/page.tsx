import Image from 'next/image';
import { ApiStatus } from './ApiStatus';

const areas = [
  {
    title: 'Websites',
    text: 'All Exprovia websites, their keys and who may use them.',
    icon: 'M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18M12 3a9 9 0 1 1 0 18a9 9 0 0 1 0-18',
    tint: 'bg-accent-soft text-accent',
  },
  {
    title: 'Services & pages',
    text: 'Write and update services, city pages and case studies.',
    icon: 'M4 5h16M4 10h16M4 15h10M4 20h7',
    tint: 'bg-success-soft text-success',
  },
  {
    title: 'Leads',
    text: 'See who contacted you from any website, in one list.',
    icon: 'M4 6h16v12H4zM4 7l8 6l8-6',
    tint: 'bg-warning-soft text-warning',
  },
  {
    title: 'Team',
    text: 'Invite people and choose what each person may change.',
    icon: 'M16 19a4 4 0 0 0-8 0M12 12a3 3 0 1 0 0-6a3 3 0 0 0 0 6M20 19a3 3 0 0 0-3-3M4 19a3 3 0 0 1 3-3',
    tint: 'bg-primary/25 text-ink',
  },
];

export default function Home() {
  return (
    <div className="relative isolate min-h-dvh overflow-hidden">
      {/* soft brand glow in the background */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 -left-32 size-96 rounded-full bg-accent/15 blur-3xl" />
        <div className="absolute top-1/3 -right-40 size-[28rem] rounded-full bg-primary/25 blur-3xl" />
        <div className="absolute -bottom-40 left-1/3 size-96 rounded-full bg-warning/10 blur-3xl" />
      </div>

      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-6 sm:px-8">
        <Image src="/logo.png" alt="Exprovia" width={500} height={147} priority className="h-9 w-auto" />
        <span className="rounded-full border border-ink/10 bg-surface/75 px-3 py-1 text-xs font-semibold text-ink-soft shadow-sm backdrop-blur">
          Admin
        </span>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col gap-10 px-5 pt-6 pb-16 sm:px-8 sm:pt-12">
        <section className="flex flex-col gap-6">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-ink/10 bg-surface/75 px-3 py-1 text-xs font-medium text-ink-soft shadow-sm backdrop-blur">
            <span className="size-1.5 rounded-full bg-accent" />
            Exprovia content dashboard
          </span>
          <h1 className="max-w-2xl text-4xl leading-tight font-semibold tracking-tight text-ink sm:text-5xl">
            Update every Exprovia website{' '}
            <span className="bg-linear-to-r from-accent to-success bg-clip-text text-transparent">
              from one place.
            </span>
          </h1>
          <p className="max-w-xl text-lg text-ink-soft">
            Change services, pages and case studies, and see new leads. No coding needed: edit, save, and the
            websites show it.
          </p>
          <div className="max-w-xl">
            <ApiStatus />
          </div>
        </section>

        <section aria-labelledby="areas" className="flex flex-col gap-4">
          <h2 id="areas" className="text-sm font-semibold tracking-wide text-ink-faint uppercase">
            What you will manage here
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {areas.map((a) => (
              <li
                key={a.title}
                className="group rounded-3xl border border-line bg-surface p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-accent/30 hover:shadow-xl hover:shadow-accent/10"
              >
                <span
                  className={`mb-4 inline-flex size-11 items-center justify-center rounded-2xl transition group-hover:scale-110 ${a.tint}`}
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
                    <path d={a.icon} />
                  </svg>
                </span>
                <h3 className="font-semibold text-ink">{a.title}</h3>
                <p className="mt-1 text-sm text-ink-soft">{a.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
