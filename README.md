# EduPortal web

Next.js App Router frontend for the sibling `../eduportal-backend` API. Implementation covers the public school homepage, category login, protected workspaces, account recovery, account setup, staff and family administration, and parent signup and child linking.

## Start

1. Use Node.js 22+ and pnpm 12.4.2.
2. Run `pnpm install`.
3. Copy `.env.example` to `.env.local`. `API_URL` is the server-only Express origin (default http://127.0.0.1:4000).
4. Start and provision the backend using its README.
5. Run `pnpm dev` and open http://localhost:3000. The backend's `FRONTEND_URL` must exactly match the browser origin.

Gmail, MongoDB, JWT and Cloudinary secrets belong only in the backend. Existing environment files are preserved.

## Routes

- `/`: generic school-style EduPortal homepage; teacher/parent/student login links only.
- `/{teacher|parent|student|admin}/login`: category login; open `/admin/login` directly.
- `/{portal}/dashboard`, `/{portal}/profile`: guarded account workspaces.
- `/admin/staff`: Super Admin directory, filters and invitation form. The staff details modal shows read-only profile information, account status actions, status history and invitation delivery.
- `/admin/students`, `/admin/parents`: Super Admin and Admissions Admin directories with invitations, status controls and account details. The parent directory also supports reviewing pending child links and selecting pre-approved links at invitation.
- `/parent/signup`, `/parent/children`: parent signup and optional child linking using student name and admission number. Parents can return later to submit requests and view approved links.
- `/student/register`, `/student/application`: student admission application and status lookup.
- `/admin/admissions`: Admissions and Super Admin review, corrections, approval and rejection.
- `/admin/settings`, `/admin/sessions`: school identity, term calendar, activation, student progression and session rollover. Records Admins can manage sessions and terms.
- `/admin/academics`, `/teacher/assignments`: academic catalog and class/subject assignments. Teachers can see their own assignments by term.
- `/admin/audit`: Super Admin audit filters, event table and details.
- `/admin/fees`, `/admin/fees/assessments`: fee structures, Super Admin review and itemized student assessments. Families can inspect assessed fees in their portal.
- `/admin/recovery`: administrative password-reset links for all account categories.
- `/account/setup#TOKEN`: single-use invite/reset links. The fragment is cleared after opening; reopen the email link if you reload this page.

Authorization is enforced by Express. Protected pages first load a real account. Fee assessments show itemized term charges. Payment collection and financial reconciliation are separate workflows.

Layouts and sidebar components provide navigation; no dashboard-shell component is used. Tailwind classes live with the markup; global CSS contains theme/font/accessibility essentials. Shared components are limited to portal context, sidebar, theme toggle and native dialog. Parents/students have simpler navigation and mobile bottom links. School identity comes from the public API on account/workspace screens; the homepage remains generic as requested.

## Verify

API requests follow the backend mounts: school branding uses `/api/school`,
staff and recovery use `/api/admin`, and profile updates use
`/api/{category}/profile/{category}`. Account setup uses
`/api/account/account/link` and `/api/account/account/complete`; teacher setup
photos use `/api/teacher/account/photo`. The repeated `account` segment matches
the current Express mount and router paths. Authentication uses `/api/auth`.

- `pnpm lint`
- `pnpm typecheck`
- `pnpm build`
- `pnpm test:smoke` (requires an existing production build)
- `pnpm verify` (lint, production build and five HTTP smoke tests)

Smoke tests start an isolated local Next.js production server, check public/category/protected initial rendering and assets, then stop it. They do not substitute for interactive browser or accessibility testing. Review 375/768/1440 px layouts, both themes, keyboard navigation, dialogs and login/setup flows against a synthetic development database.

Keep HTTPS and the same-origin `/api/*` proxy in production. The backend retains its original authentication cookies and refresh endpoint. The API client does not rotate tokens or automatically retry requests. Session credentials and recovery tokens are never stored in localStorage; only theme preference is persisted.

Current upstream ESLint plugin peer ranges include warnings with ESLint 10; the actual lint command passes. Backend implementation status, decisions and API contracts are documented in `../eduportal-backend/docs`.
