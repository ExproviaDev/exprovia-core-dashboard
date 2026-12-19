export type Role = 'SUPER_ADMIN' | 'CONTENT_WRITER' | 'LEAD_MANAGER' | 'HR';
export type Me = { id: string; email: string; name: string; role: Role; lastLoginAt: string | null };

// Plain words for people who don't know the role codes
export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: 'Super admin',
  CONTENT_WRITER: 'Content writer',
  LEAD_MANAGER: 'Lead manager',
  HR: 'HR',
};

// What each role may do, in plain words (shown when picking a role)
export const ROLE_HELP: Record<Role, string> = {
  SUPER_ADMIN: 'Can do everything, including adding people and changing websites.',
  CONTENT_WRITER: 'Can write and update services, solutions, pages, case studies and articles.',
  LEAD_MANAGER: 'Can see and manage leads from the websites.',
  HR: 'Can post jobs, edit the careers page and form, and manage job applications.',
};

// Every dashboard step adds one line here. roles: [] means SUPER_ADMIN only.
// This list builds the sidebar, and AppShell uses it to let a user into a page or send them home.
// icon: one SVG path (24×24, stroke).
export const NAV: { href: string; label: string; roles: Role[]; icon: string }[] = [
  {
    href: '/services',
    label: 'Services',
    roles: ['CONTENT_WRITER'],
    icon: 'M4 5h16M4 10h16M4 15h10M4 20h7',
  },
  {
    href: '/solutions',
    label: 'Solutions',
    roles: ['CONTENT_WRITER'],
    icon: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.9V16h5v-.2c0-.8.4-1.5 1-1.9A6 6 0 0 0 12 3',
  },
  {
    href: '/insights',
    label: 'Insights',
    roles: ['CONTENT_WRITER'],
    icon: 'M4 5h16v14H4zM8 9h8M8 13h8M8 17h5',
  },
  {
    href: '/case-studies',
    label: 'Case studies',
    roles: ['CONTENT_WRITER'],
    icon: 'M4 7h16v12H4zM9 7V5h6v2M4 12h16',
  },
  {
    href: '/work',
    label: 'Work',
    roles: ['CONTENT_WRITER'],
    icon: 'M3 4h18v16H3zM7 8h10M7 12h10M7 16h6',
  },
  {
    href: '/reviews',
    label: 'Reviews',
    roles: ['CONTENT_WRITER'],
    icon: 'M12 3l2.7 5.6l6.1.9l-4.4 4.3l1 6.1L12 17l-5.4 2.9l1-6.1l-4.4-4.3l6.1-.9z',
  },
  {
    href: '/sites',
    label: 'Websites',
    roles: [],
    icon: 'M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18M12 3a9 9 0 1 1 0 18a9 9 0 0 1 0-18',
  },
  {
    href: '/revalidation',
    label: 'Revalidation',
    roles: [],
    icon: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  },
  {
    href: '/mappings',
    label: 'Mappings',
    roles: ['CONTENT_WRITER'],
    icon: 'M4 6h10M4 12h10M4 18h10M18 4v16M15 7l3-3l3 3M15 17l3 3l3-3',
  },
  {
    href: '/leads',
    label: 'Leads',
    roles: ['LEAD_MANAGER'],
    icon: 'M4 6h16v12H4zM4 7l8 6l8-6',
  },
  {
    href: '/email',
    label: 'Email',
    roles: ['LEAD_MANAGER'],
    icon: 'M3 11l18-8l-8 18l-2-8l-8-2ZM11 13l4-4',
  },
  {
    href: '/careers',
    label: 'Careers',
    roles: ['HR'],
    icon: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  },
  {
    href: '/users',
    label: 'Users',
    roles: [],
    icon: 'M16 19a4 4 0 0 0-8 0M12 12a3 3 0 1 0 0-6a3 3 0 0 0 0 6M20 19a3 3 0 0 0-3-3M4 19a3 3 0 0 1 3-3',
  },
];

// SUPER_ADMIN sees everything — the backend does the same
export const canSee = (role: Role, roles: Role[]) => role === 'SUPER_ADMIN' || roles.includes(role);

/** /services/edit → the /services entry */
export const navFor = (pathname: string) =>
  NAV.find((n) => pathname === n.href || pathname.startsWith(n.href + '/'));

/**
 * Only a path on this site; "//evil.com", "https://…" or "/\t/evil.com" → home.
 * The URL parser strips tabs and newlines and reads "\" as "/", so a prefix check is not enough:
 * resolve against a fixed origin and keep the result only if it stayed on that origin.
 */
const LOCAL = 'http://dashboard.invalid';
export function safeNext(v: string | null) {
  if (!v || !v.startsWith('/')) return '/';
  try {
    const url = new URL(v, LOCAL);
    return url.origin === LOCAL ? url.pathname + url.search + url.hash : '/';
  } catch {
    return '/';
  }
}
