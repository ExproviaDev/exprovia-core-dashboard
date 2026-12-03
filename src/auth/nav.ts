export type Role = 'SUPER_ADMIN' | 'CONTENT_WRITER' | 'LEAD_MANAGER';
export type Me = { id: string; email: string; name: string; role: Role; lastLoginAt: string | null };

// Plain words for people who don't know the role codes
export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: 'Super admin',
  CONTENT_WRITER: 'Content writer',
  LEAD_MANAGER: 'Lead manager',
};

// Every dashboard step adds one line here. roles: [] means SUPER_ADMIN only.
// This list builds the sidebar, and AppShell uses it to let a user into a page or send them home.
// icon: one SVG path (24×24, stroke).
export const NAV: { href: string; label: string; roles: Role[]; icon: string }[] = [];

// SUPER_ADMIN sees everything — the backend does the same
export const canSee = (role: Role, roles: Role[]) => role === 'SUPER_ADMIN' || roles.includes(role);

/** /services/edit → the /services entry */
export const navFor = (pathname: string) =>
  NAV.find((n) => pathname === n.href || pathname.startsWith(n.href + '/'));

/** Only a path on this site; "//evil.com" or "https://…" → home */
export const safeNext = (v: string | null) =>
  v && v.startsWith('/') && !v.startsWith('//') && !v.startsWith('/\\') ? v : '/';
