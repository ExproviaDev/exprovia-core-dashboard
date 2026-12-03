# Exprovia Core Dashboard (`exprovia-core-dashboard`)

The **Admin Dashboard** for Exprovia. The team uses it to manage content, sites, users and leads for all six websites (exprovia.com + 5 portfolio sites). The dashboard has no database of its own: every read and write goes through the Admin API (`/api/v1/admin/*`) of [`exprovia-core-backend`](https://github.com/ExproviaDev/exprovia-core-backend).

- **Backend API:** `exprovia-core-backend` (Hono + PostgreSQL)
- **Production domain (planned):** `admin.exprovia.com`
- **Local:** `http://localhost:3001`

> **Current status:** the project is set up (Next.js + Tailwind). Login and the other pages are not built yet. See [Page roadmap](#page-roadmap) for what comes when.

---

## Tech stack

| Part | Version | Why |
| :--- | :--- | :--- |
| **Next.js** (App Router, Turbopack) | 16.5 | Routing, build, dev server |
| **React** | 19 | UI |
| **TypeScript** | strict mode | Type safety across the codebase |
| **Tailwind CSS** | 4.3.5 (`@tailwindcss/postcss`) | Styling |
| **ESLint** | 10 (`eslint-config-next`) | Linting |
| **Node.js** | 22 (pinned in `package.json` → `devEngines`) | Same runtime as the backend |
| **pnpm** | 12 | Package manager |

---

## Prerequisites

1. **Node.js**, any version. pnpm downloads and uses Node 22 for this project on its own.
2. **pnpm 12**: `corepack enable`
3. **Git** and the **GitHub CLI** (`gh auth login`)
4. The **backend running locally** for login and everything after it (see below).

---

## Local setup

```powershell
git clone https://github.com/ExproviaDev/exprovia-core-dashboard.git
cd exprovia-core-dashboard
pnpm install
pnpm dev
```

Open **http://localhost:3001** in the browser.

Check that the project runs on the right Node version:

```powershell
pnpm exec node -v    # must be v22.x
```

> Always run things through `pnpm <script>` (`pnpm dev`, `pnpm build`, …) so they run on Node 22. Running `node` or `npx` directly uses the global Node on your machine.

### Running the backend (needed for data)

Following the backend repo's README and guide:

```powershell
cd ..\exprovia-core-backend
docker compose up -d
pnpm db:migrate
pnpm db:seed
pnpm dev             # http://localhost:4000
```

The dashboard runs on port **3001** because the backend's `ADMIN_CORS_ORIGIN` defaults to `http://localhost:3001`. If you change the port, change the backend `.env` too, or CORS will block the requests.

### Local test users

`pnpm db:seed` creates these three users. Their password is `SEED_ADMIN_PASSWORD` from the backend `.env`.

| Email | Role |
| :--- | :--- |
| `admin@exprovia.test` | `SUPER_ADMIN` |
| `writer@exprovia.test` | `CONTENT_WRITER` |
| `leads@exprovia.test` | `LEAD_MANAGER` |

> These are for local development only. Never write production users or passwords in this repo, in issues or in PRs. The repo is public.

---

## Scripts

| Command | What it does |
| :--- | :--- |
| `pnpm dev` | Dev server on port 3001 (Turbopack) |
| `pnpm build` | Production build |
| `pnpm start` | Runs the production build on port 3001 |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | Generates route types, then `tsc --noEmit` |

Before opening a PR, run at least:

```powershell
pnpm lint
pnpm typecheck
pnpm build
```

---

## Talking to the backend

- Every request goes to `http://localhost:4000/api/v1/admin/*` (the API domain in production).
- On login the backend sets an **HttpOnly cookie `exp_admin`**. The cookie belongs to the API domain, so every request needs `credentials: 'include'`. JavaScript cannot read the token. Never store a token in `localStorage`.
- Responses always use one format:
  - Success: `{ "success": true, "data": … }` (lists also include `meta`)
  - Error: `{ "success": false, "error": { "code", "message", "details"? }, "requestId" }`
- How to show errors:
  - `400 VALIDATION_ERROR` → red text under the field named by `details[].path`
  - `409 CONFLICT` → on the slug or email field
  - `401` → redirect to the login page
  - `403` → "You do not have permission for this action"
  - Anything else → a toast, including the `requestId`
- Copy form validation rules (min, max, regex) from the backend's `src/validators/*.ts`. The browser checks for convenience; the backend always has the final say.

---

## Who sees what

| Page | `SUPER_ADMIN` | `CONTENT_WRITER` | `LEAD_MANAGER` |
| :--- | :---: | :---: | :---: |
| Users | ✅ | — | — |
| Sites (create and rotate keys) | ✅ | — | — |
| Services, Locations, Case studies | ✅ | ✅ | — |
| Sections (homepage, navigation) | ✅ | ✅ | — |
| Mappings (which content shows on which site) | ✅ | ✅ | — |
| Revalidation | ✅ | — | — |
| Leads | ✅ | — | ✅ |

The sidebar only shows the pages for the user's role. The real protection is in the backend: without permission the API returns `403`.

---

## Page roadmap

Each page is built right after the backend API it uses is done.

| Ticket | Page | Depends on (backend) |
| :--- | :--- | :--- |
| ADM-1 | Quality checks (Prettier, hooks, CI), env validation, API client | EXP-3 (admin login) |
| ADM-2 | Login, role-based sidebar, logout | EXP-3 (admin login) |
| ADM-3 | Shared DataTable + Users page | EXP-5 (users) |
| ADM-4 | Sites page: show a new key once, rotate | EXP-4 (sites) |
| ADM-5 | Services page: SEO and HTML fields | EXP-6 (services) |
| ADM-6 | Locations page | EXP-7 (locations) |
| ADM-7 | Case studies, Sections + megaMenu editor | EXP-8 (case studies, sections) |
| ADM-8 | Revalidation page | EXP-9 (revalidation) |
| ADM-9 | Mappings page | EXP-10 (mappings) |
| ADM-10 | Leads page: filters, CSV export, retry | EXP-14 (admin leads) |
| ADM-11 | Live on `admin.exprovia.com` | EXP-16 (deploy) |

**Kept small on purpose in week 1:** HTML content uses a textarea + preview (rich editor later), mapping order uses ↑↓ buttons (drag and drop later), and there is no CSV import UI.

---

## Git workflow

Same rules as the backend repo:

- **One ticket = one branch = one PR.** Branch name: `arfan/ADM-<n>-short-name`, always from the latest `origin/main`.
- **PR title:** Conventional Commit + ticket + name, e.g. `feat: ADM-3 users page (Arfan)`.
- **Commit message:** `type(scope): short English sentence`. Types: `feat`, `fix`, `chore`, `test`, `docs`, `style`.
- Before every push: `git fetch origin` → `git merge origin/main`. **Merge, never rebase.**
- **Never:** push to `main`, `git push --force`, commit `.env` or any secret, or `git add .` (always add files by name).
- If the previous ADM PR is not merged yet, branch from it and write `Depends on #<PR number>` at the top of the PR body.
- In the PR body, name the backend (EXP) PR the page depends on.

### Check by hand before every PR

- [ ] Opened the page as all three roles (`admin@`, `writer@`, `leads@exprovia.test`)
- [ ] Reload keeps the change; Back returns to the same place
- [ ] Tried empty, very long and invalid values in every form
- [ ] No sideways scroll at 390px width (mobile)
- [ ] With the backend stopped, the page does not break and shows "Cannot reach the API"

Write these in the **Manual check** section of the PR body.

---

## Folder structure

```text
exprovia-core-dashboard/
├── public/              # static files (icons, images)
├── src/
│   └── app/             # Next.js App Router: each folder is a route
│       ├── layout.tsx   # outer layout for every page
│       ├── page.tsx     # the "/" page
│       └── globals.css  # Tailwind import + global styles
├── next.config.ts
├── postcss.config.mjs   # Tailwind's PostCSS plugin
├── eslint.config.mjs
├── tsconfig.json        # path alias: @/* → src/*
└── package.json         # Node 22 pin (devEngines), scripts
```

---

## Troubleshooting

| Problem | Fix |
| :--- | :--- |
| `Port 3001 is already in use` | Another dev server is running; stop it |
| CORS error on API calls | Check the backend is running and its `.env` has `ADMIN_CORS_ORIGIN=http://localhost:3001` |
| Login works, but the next request returns `401` | The request is missing `credentials: 'include'` |
| `pnpm exec node -v` does not show v22 | Run `pnpm install` again (pnpm downloads Node 22 itself) |
