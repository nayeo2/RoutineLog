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
- Design: use black and white (`#000000`, `#FFFFFF`) with `#BCE3FA` as the only accent. Use pixel dots, square UI, hard black shadows, and an original retro OS window style. Do not use modern rounded cards, gradients, colored status badges, or unnecessary decoration.
- Classic Macintosh is a period reference only. Do not copy actual OS screens, logos, system icons, or proprietary assets. Create original pixel icons and title bars.
- Fonts: DungGeunMo and Pixel Operator. Verify distributable licenses and provide notices before self-hosting. If unavailable, use system font fallbacks. Preserve readability and accessibility for long Korean text.
- Mobile first; support widths of 320–480px and safe areas. On desktop, center the same mobile UI. Keep the bottom Home/Calendar/Profile navigation.
- States are `pending`, `success`, and `failed`. New routines are `pending`. The server confirms `success` only after video validation and storage. A failure is confirmed after its reason is saved.
- Dates use the user's local date (default `Asia/Seoul`); start times use 24-hour `HH:mm`. Never derive dates by truncating a UTC date string.
- Recurring routines must create individual date occurrences, prevent duplicates, preserve deletion exceptions, and retain history.
- User videos and profile images are stored privately. Verify ownership and apply RLS for all reads and changes. Never include service-role keys, database secrets, or worker secrets in the client.
- Never fake upload, verification, or merge success, or bypass privacy with a public bucket. If demo mode exists, label it clearly and keep it separate from production data.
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

## Initial work instruction
Start with Phase 1. Before implementation, report the current repository state and execution plan. Build and verify the basic mobile screen, three tabs and authentication entry, PWA manifest, and service worker. If no Supabase project/environment variables exist, document connection steps and required values; do not claim the integration is complete. Proceed sequentially from Phase 2 afterward.
