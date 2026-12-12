import Link from 'next/link';

/** The secondary link button at the top right of a list page (Categories, Default process …) */
export const headerLinkClass =
  'inline-flex w-full min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-ink/15 bg-surface/80 px-5 py-2.5 text-sm font-bold whitespace-nowrap text-ink shadow-sm transition-colors hover:bg-canvas focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto';

/** "Categories": the same button on services, solutions, Work and insights */
export function CategoriesLink({ href }: { href: string }) {
  return (
    <Link href={href} className={headerLinkClass}>
      Categories
    </Link>
  );
}
