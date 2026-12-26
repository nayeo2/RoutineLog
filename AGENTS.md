# AGENTS.md — Routine Log Development Rules

## Goals and documentation
Routine Log is a mobile-only video-verification routine management PWA. Users record daily routines and watch successful verification videos as date-based vlogs. The default UI language is Korean.

Before starting work, read the following documents and confirm the scope of changes:
- `docs/PRD.md`: product features, priorities, and acceptance criteria
- `docs/DESIGN.md`: finalized design and screen/component rules
- `docs/DATABASE.md`: data model, access permissions, and recurrence consistency
- `docs/ARCHITECTURE.md`: technology stack, APIs, and video processing flow
- `docs/TASKS.md`: phased work and completion criteria

The user's latest explicit decision takes precedence. Do not resolve conflicts between documents by making an arbitrary change; report them. The technical/policy details below are initial design proposals. If an existing repository is present, inspect it first and confirm conflicts with the user.

## Absolute rules
- Design: use a minimalist early-2000s Korean mini-homepage aesthetic with a pastel sky-blue graph-paper background, white diary frames, thin borders, dotted separators, compact menu tabs, original pixel icons, black text, and `#BCE3FA` as the primary accent. Do not reproduce proprietary mini-homepage assets or screens.
- Font: use locally hosted Galmuri v2.40.4 WOFF2 for Korean and English UI. Include the official SIL Open Font License 1.1 notice and preserve readability on mobile.
- Mobile first; support widths of 320–480px and safe areas. On desktop, center the same mobile UI. Use compact Diary/Calendar/Profile tabs.
- RoutineLog is currently a single-user personal app. Open Home directly. Do not show login, registration, logout, session checks, or protected-route redirects. Store current single-user data locally until a secure backend access strategy is approved. Authentication and multi-user support are deferred.
- States are `pending`, `success`, and `failed`. New routines are `pending`. In the current single-user mode, set `success` only after an IndexedDB video write and read-back confirm the Blob and metadata. In a future backend, require server-side validation and storage confirmation. A failure is confirmed after its reason is saved.
- Dates use the user's local date (default `Asia/Seoul`); start times use 24-hour `HH:mm`. Never derive dates by truncating a UTC date string.
- Recurring routines must create individual date occurrences, prevent duplicates, preserve deletion exceptions, and retain history.
- User videos and profile images are stored privately. Verify ownership and apply RLS for all reads and changes. Never include service-role keys, database secrets, or worker secrets in the client.
- Keep local personal data on the device and explain where it is stored. Keep videos private. Do not disable RLS or introduce unrestricted public database/storage access when a backend is added.
- Store local video Blobs only in IndexedDB, never localStorage. Browser storage is origin-scoped and best-effort; handle quota errors and never claim cloud backup or cross-device sync.
- Never fake upload, verification, or merge success. If demo mode exists, label it clearly and keep it separate from production data.
- Captions/video editing are priority 4 and are not part of the MVP.

## Working method
1. Inspect the repository, existing descriptions/tests, and package manager. For a new project, initialize with Next.js App Router, TypeScript, Tailwind CSS, and Supabase by default.
2. Work only on the applicable TASKS phase. Explain and ask when a new dependency, external service setup, cost, or secret decision is needed.
3. Write data changes as version-controlled SQL migrations. Clearly separate development seeds/test data.
4. Keep PRs/commits small and feature-scoped; do not overwrite existing changes without authorization. Do not run destructive data operations or production deployments without user confirmation.
5. Include input validation (client UX and server authorization/consistency), failure/empty states, loading, retry, and accessibility.
6. Verify service-version APIs, installability requirements, video codec support, and licenses against official documentation and the actual environment during implementation. Pin versions with a lockfile; do not assume a version is current.
7. Add unit/integration/E2E tests per feature. When possible run lint, typecheck, test, build, and mobile viewport checks. Do not hide checks that could not run or why.
8. Report changed files, completed/incomplete work, test results, required environment variable names (not values), next steps, and user decisions. Update TASKS checkboxes only when actual completion criteria are met.

## Authorized Git delivery workflow
- After a user-approved implementation task, run lint, type checks, tests, and the production build before committing. Fix and rerun any failed check.
- Review the staged and unstaged diff. Exclude secrets, environment files, credentials, and temporary test/screenshot artifacts. Preserve unrelated user changes without staging them.
- Create a concise, descriptive English commit. Push the completed commit to the origin main branch when the user has authorized this workflow. Use a normal fast-forward push only; never force push.
- Verify that the remote main branch contains the committed SHA. Check the associated Vercel deployment when status access is available and report when it is not.
- If validation fails, a Git conflict occurs, or the push is rejected, stop and report the issue. Do not push broken or conflicted changes.
- A push does not authorize starting another development phase unless the user has explicitly authorized a sequence of phases in the same request. In that case, verify, commit, and push each phase separately, then continue only through the authorized limit.

## Initial work instruction
Start with Phase 1. Before implementation, report the current repository state and execution plan. Build and verify the single-user mobile home, compact Diary/Calendar/Profile tabs, local persistence, Galmuri typography, PWA manifest, and service worker. Keep authentication deferred until a secure backend access strategy is approved. Proceed sequentially from Phase 2 only after the current user authorizes it.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
