# Exprovia Core Dashboard (`exprovia-core-dashboard`)

Exprovia-র **Admin Dashboard**। এখান থেকে টিম ৬টা website-এর (exprovia.com + ৫টা portfolio) সব content, site, user আর lead সামলায়। Dashboard-এর নিজের কোনো database নেই। সব data আসে আর যায় [`exprovia-core-backend`](https://github.com/ExproviaDev/exprovia-core-backend)-এর Admin API (`/api/v1/admin/*`) দিয়ে।

- **Backend API:** `exprovia-core-backend` (Hono + PostgreSQL)
- **Production domain (পরিকল্পনা):** `admin.exprovia.com`
- **Local:** `http://localhost:3001`

> **এখনকার অবস্থা:** project setup হয়েছে (Next.js + Tailwind)। Login আর অন্য page এখনো বানানো হয়নি। নিচের [Page পরিকল্পনা](#page-পরিকল্পনা) অংশে কোনটা কখন আসবে লেখা আছে।

---

## Tech stack

| জিনিস | Version | কেন |
| :--- | :--- | :--- |
| **Next.js** (App Router, Turbopack) | 16.5 | Routing, build, dev server |
| **React** | 19 | UI |
| **TypeScript** | strict mode | পুরো code-এ type safety |
| **Tailwind CSS** | 4.3.5 (`@tailwindcss/postcss`) | Styling |
| **ESLint** | 10 (`eslint-config-next`) | Lint |
| **Node.js** | 22 (`package.json`-এর `devEngines`-এ pin করা) | Backend-এর সাথে একই runtime |
| **pnpm** | 12 | Package manager |

---

## শুরু করার আগে যা লাগবে

1. **Node.js** যেকোনো version। pnpm নিজে এই project-এর জন্য Node 22 নামিয়ে চালায়।
2. **pnpm 12**: `corepack enable`
3. **Git** আর **GitHub CLI** (`gh auth login`)
4. Login-সহ সব কাজের জন্য local-এ **backend চালু থাকতে হবে** (নিচে দেখো)।

---

## Local setup

```powershell
git clone https://github.com/ExproviaDev/exprovia-core-dashboard.git
cd exprovia-core-dashboard
pnpm install
pnpm dev
```

Browser-এ খোলো: **http://localhost:3001**

Project-এর Node version ঠিক আছে কিনা দেখতে:

```powershell
pnpm exec node -v    # v22.x হতে হবে
```

> সবসময় `pnpm <script>` দিয়ে চালাবে (`pnpm dev`, `pnpm build` …)। তাহলে Node 22-এ চলে। সরাসরি `node` বা `npx` দিলে তোমার PC-র global Node চলবে।

### Backend চালু করা (dashboard-এর data-র জন্য)

Backend repo-র README আর guide অনুযায়ী:

```powershell
cd ..\exprovia-core-backend
docker compose up -d
pnpm db:migrate
pnpm db:seed
pnpm dev             # http://localhost:4000
```

Dashboard port **3001**-এ চলে, কারণ backend-এর `ADMIN_CORS_ORIGIN`-এর default `http://localhost:3001`। Port বদলালে backend-এর `.env`-ও বদলাতে হবে, নইলে CORS আটকাবে।

### Local-এর test user

`pnpm db:seed` এই তিনটা user বানায়। Password backend-এর `.env`-এর `SEED_ADMIN_PASSWORD`।

| Email | Role |
| :--- | :--- |
| `admin@exprovia.test` | `SUPER_ADMIN` |
| `writer@exprovia.test` | `CONTENT_WRITER` |
| `leads@exprovia.test` | `LEAD_MANAGER` |

> এগুলো শুধু local-এর জন্য। Production-এর user বা password কখনো এই repo-তে, issue-তে বা PR-এ লিখবে না। Repo public।

---

## Scripts

| Command | কী করে |
| :--- | :--- |
| `pnpm dev` | Dev server, port 3001 (Turbopack) |
| `pnpm build` | Production build |
| `pnpm start` | Build করা version চালায়, port 3001 |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | Route type তৈরি করে, তারপর `tsc --noEmit` |

PR খোলার আগে অন্তত চালাবে:

```powershell
pnpm lint
pnpm typecheck
pnpm build
```

---

## Backend-এর সাথে যোগাযোগ

- সব request যায় `http://localhost:4000/api/v1/admin/*`-এ (production-এ API-র domain)।
- Login করলে backend একটা **HttpOnly cookie `exp_admin`** দেয়। Cookie-টা API-র domain-এর, তাই প্রতিটা request-এ `credentials: 'include'` দিতে হবে। JavaScript token পড়তে বা রাখতে পারে না, আর `localStorage`-এ token রাখবে না।
- Response সবসময় এক format-এ আসে:
  - ঠিক হলে: `{ "success": true, "data": … }` (list হলে সাথে `meta`)
  - ভুল হলে: `{ "success": false, "error": { "code", "message", "details"? }, "requestId" }`
- Error দেখানোর নিয়ম:
  - `400 VALIDATION_ERROR` → `details[].path` যে field-এর, সেই field-এর নিচে লাল লেখা
  - `409 CONFLICT` → slug বা email field-এ
  - `401` → login page-এ পাঠাও
  - `403` → "এই কাজের অনুমতি নেই"
  - বাকি সব → toast-এ দেখাও, সাথে `requestId`
- Form-এর validation rule (min, max, regex) backend-এর `src/validators/*.ts` থেকে copy করবে। Browser-এ check থাকলেও শেষ কথা backend-এর।

---

## Role অনুযায়ী কে কী দেখবে

| Page | `SUPER_ADMIN` | `CONTENT_WRITER` | `LEAD_MANAGER` |
| :--- | :---: | :---: | :---: |
| Users | ✅ | — | — |
| Sites (key তৈরি ও rotate) | ✅ | — | — |
| Services, Locations, Case studies | ✅ | ✅ | — |
| Sections (homepage, navigation) | ✅ | ✅ | — |
| Mappings (কোন content কোন site-এ) | ✅ | ✅ | — |
| Revalidation | ✅ | — | — |
| Leads | ✅ | — | ✅ |

Sidebar-এ শুধু নিজের role-এর page দেখাবে। তবে আসল নিরাপত্তা backend-এ: অনুমতি না থাকলে API `403` দেয়।

---

## Page পরিকল্পনা

প্রতিটা page বানানো হবে backend-এর সেই API শেষ হওয়ার ঠিক পরে।

| Ticket | Page | যে backend কাজের উপর নির্ভর করে |
| :--- | :--- | :--- |
| ADM-1, ADM-2 | Project setup, Login, role অনুযায়ী sidebar, Logout | EXP-3 (admin login) |
| ADM-3 | সবার জন্য একটা DataTable + Users page | EXP-5 (users) |
| ADM-4 | Sites page: নতুন key একবারই দেখানো, rotate | EXP-4 (sites) |
| ADM-5 | Services page: SEO আর HTML field | EXP-6 (services) |
| ADM-6 | Locations page | EXP-7 (locations) |
| ADM-7 | Case studies, Sections + megaMenu editor | EXP-8 (case studies, sections) |
| ADM-8 | Revalidation page | EXP-9 (revalidation) |
| ADM-9 | Mappings page | EXP-10 (mappings) |
| ADM-10 | Leads page: filter, CSV export, retry | EXP-14 (admin leads) |
| ADM-11 | `admin.exprovia.com`-এ live | EXP-16 (deploy) |

**প্রথম সপ্তাহে ইচ্ছা করে ছোট রাখা হয়েছে:** HTML content-এর জন্য textarea + preview (rich editor পরে), mapping-এর order ↑↓ বাটনে (drag পরে), CSV import-এর UI নেই।

---

## Git workflow

Backend repo-র নিয়মই এখানে:

- **এক ticket = এক branch = এক PR।** Branch-এর নাম: `arfan/ADM-<n>-short-name`। সবসময় latest `origin/main` থেকে খুলবে।
- **PR title:** Conventional Commit + ticket + নাম, যেমন `feat: ADM-3 users page (Arfan)`।
- **Commit message:** `type(scope): ছোট English বাক্য`। Type: `feat`, `fix`, `chore`, `test`, `docs`, `style`।
- Push-এর আগে: `git fetch origin` → `git merge origin/main`। **Merge, কখনো rebase না।**
- **কখনো না:** `main`-এ সরাসরি push, `git push --force`, `.env` বা কোনো secret commit, `git add .` (সবসময় file-এর নাম লিখে add)।
- আগের ADM PR merge না হলে নতুন branch আগেরটার উপর খুলবে, আর PR body-তে লিখবে `Depends on #<PR নম্বর>`।
- PR body-তে লিখবে কোন backend (EXP) PR-এর উপর নির্ভর করে।

### প্রতিটা PR-এর আগে হাতে যা দেখবে

- [ ] তিনটা role (`admin@`, `writer@`, `leads@exprovia.test`) দিয়েই page খুলে দেখেছ
- [ ] Reload দিলে বদল টিকে থাকে; Back দিলে একই জায়গায় ফেরে
- [ ] খালি, অনেক লম্বা আর ভুল মান দিয়ে form চেষ্টা করেছ
- [ ] 390px width-এ (mobile) পাশে scroll আসে না
- [ ] Backend বন্ধ থাকলে page ভেঙে যায় না, "API-তে পৌঁছানো যাচ্ছে না" দেখায়

PR body-র **Manual check** অংশে এগুলো লিখবে।

---

## Folder structure

```text
exprovia-core-dashboard/
├── public/              # static file (icon, image)
├── src/
│   └── app/             # Next.js App Router: প্রতিটা folder = একটা route
│       ├── layout.tsx   # সব page-এর বাইরের layout
│       ├── page.tsx     # "/" page
│       └── globals.css  # Tailwind import + global style
├── next.config.ts
├── postcss.config.mjs   # Tailwind-এর PostCSS plugin
├── eslint.config.mjs
├── tsconfig.json        # path alias: @/* → src/*
└── package.json         # Node 22 pin (devEngines), scripts
```

---

## সমস্যা হলে

| সমস্যা | সমাধান |
| :--- | :--- |
| `Port 3001 is already in use` | অন্য কোনো dev server চলছে, সেটা বন্ধ করো |
| API call-এ CORS error | Backend চালু আছে কিনা দেখো, আর backend-এর `.env`-এ `ADMIN_CORS_ORIGIN=http://localhost:3001` আছে কিনা |
| Login হয়, কিন্তু পরের request-এ `401` | Request-এ `credentials: 'include'` দেওয়া হয়নি |
| `pnpm exec node -v` v22 দেখায় না | `pnpm install` আবার চালাও (pnpm নিজে Node 22 নামায়) |
