# TASKS — Codex Development Roadmap

All checkboxes below start unchecked. Writing documentation does not mean app development is complete. Keep PRD priorities F01–F43 unchanged. After meeting a phase's completion criteria and reporting test results, proceed to the next phase.

## Phase 1. App foundation and authentication (priority 1)
- [x] Inspect repository/runtime, finalize technology stack, initialize project, lockfile, and lint/typecheck/test/build commands
- [x] Mobile app shell, three tabs, Home/Calendar/Profile screen skeletons (F01, F02)
- [x] DESIGN color tokens, original pixel icons, shared buttons/OS window presentation
- [ ] Obtain distributable DungGeunMo and Pixel Operator files and provide license notices (system fallbacks are active until verified files are available)
- [x] Implement Supabase email sign-up/login/logout, cookie-backed session refresh, and server-verified protected routes (F03)
- [x] Verify local Supabase URL/key configuration and Auth health endpoint connectivity without exposing values
- [ ] Verify sign-up/login/logout with a development account and configured Supabase redirect settings
- [x] Add the initial profile schema, Auth-user trigger, and owner-only profile RLS migration
- [ ] Apply the profile migration to the configured development project and verify its RLS behavior
- [x] PWA manifest/service worker, original icons, safe-area layout, install guidance, entry-shell offline fallback
- [ ] Verify installability and offline behavior on actual iOS and Android devices over HTTPS

**Completion criteria:** Tabs work at 320–480px without horizontal overflow; logout restricts data/protected routes. Verify actual login with a development account. Test installability and network error handling. If there is no external account/key, mark only UI as complete and leave auth/install verification pending.

**Phase 1 implementation status:** Supabase configuration is present locally and excluded from Git. Auth/session/protected-route code and the profile/RLS migration are implemented. The migration has not been applied, and a real account flow/RLS test still needs to run against the development project. Actual-device PWA checks and font-license verification also remain pending.

## Phase 2. Dates, recurrence, and routine CRUD (priority 1)
- [ ] `daily_routines`, `recurring_routines`, RLS, uniqueness/migrations (F04, F05)
- [ ] Home today date/weekly calendar, date selection lookup (F06, F07)
- [ ] Routine list/time sorting (F08, F09)
- [ ] 24-hour selection/title/weekday form and CRUD (F10, F11, F12, F13)
- [ ] Generate missing recurrence occurrences per date; prevent duplicate concurrent requests (F14)
- [ ] Default pending, success/failure selection UI, save failure reason/change state (F15, F16, F17; actual success confirmation in Phase 3)
- [ ] Data foundation and minimum confirmation for single/future deletion (partial F27, F37)
- [ ] Basic empty/loading/error/past edit/recurrence deletion exception UI (related to F38)

**Completion criteria:** Generate recurrences even on dates with ordinary routines. No duplicates on date re-query/concurrent query. A deleted single occurrence does not reappear. Week boundaries/weekday/time sorting, failure reasons, and past edits work. Cannot query/edit another account. Never confirm success without video.

## Phase 3. Video verification (priority 1 + dependent validation)
- [ ] Private staging/routine-videos, ownership-based access/signed URLs and path rules (F36)
- [ ] Record/select from gallery, preview, save or re-record/reselect (F18)
- [ ] Actual file upload/progress/retry, server duration/format validation and conversion worker (F19, F40)
- [ ] DB transaction on job success; confirm success and clear failure reason (F20)
- [ ] Existing video replacement/state reset, merge invalidation, file cleanup
- [ ] Test actual mobile camera/selection/playback

**Completion criteria:** Store videos up to 15 seconds; reject longer/corrupt videos. Existing state is preserved after camera cancel/permission denial/upload failure/normalization failure. No old video exposure or false success. Stored MP4 plays. State the tolerance policy for the 15-second boundary based on actual file metadata.

## Phase 4. History and recurrence management (priority 2)
- [ ] Monthly calendar and month navigation (F21)
- [ ] Date status/failure reason/video lookup (F22, F23, F24)
- [ ] View Profile (F28)
- [ ] Add/edit/delete recurring routines and choose scope (F25, F26, F27)
- [ ] Bulk deletion confirmation and impact guidance (F37)
- [ ] Finalize empty routine/no-video date handling (F38, F39)
- [ ] Read/save routine video order (F31)
- [ ] 15-second validation UI/final real mobile check (F40)

**Completion criteria:** Show date history and failure reasons, play individual private clips, preserve past history after recurrence edits, clearly state delete scope. Disable button if no video. Order changes persist after reload.

## Phase 5. Vlog merge (priority 2)
- [ ] `daily_vlogs`/`video_jobs` DB and permissions, status/composition version contract
- [ ] Internal job queue/FFmpeg worker, unify video specs and merge in order (F32)
- [ ] NOT_CREATED/PROCESSING/COMPLETED/FAILED + retry and duplicate execution prevention (F33)
- [ ] Watch Video and play merged file using signed URL (F34)
- [ ] Invalidate/regenerate on add/delete/replace/reorder
- [ ] Handle leaving/returning during job, timeout/race/failure recovery, unused-file cleanup

**Completion criteria:** Two or more real clips merge into one MP4 and play in intended order. A single clip is handled too. Concurrent clicks refer to the same job. A stale result is not published after a change during merge. Failures can be retried. Access tests pass.

## Phase 6. Profile and entry screen (priority 3)
- [ ] Edit profile name (F29)
- [ ] Upload/replace photo and validate it (F30)
- [ ] Original pixel logo/entry screen/Start (F35)

**Completion criteria:** Edit save/cancel/failure work; values persist after refresh. Other accounts cannot access the profile. Valid session enters Home; unauthenticated session enters login.

## Phase 7. Future features (priority 4 / excluded from MVP)
- [ ] Add captions to videos (F41)
- [ ] Edit individual videos (F42)
- [ ] Edit vlogs (F43)

Redesign editing UX/text/file retention/reprocessing costs and implement after approval.

## Shared pre-release review
- [ ] Code: lint, typecheck, unit/integration/E2E, actual successful production build
- [ ] UX: 320/375/390/430/480px, large text, keyboard/notch, date/status comprehension, modal focus
- [ ] PWA: iOS Safari home screen and Android install/relaunch, HTTPS, offline/logout
- [ ] Security: cross-user RLS and storage path attacks, no service keys in client bundle, API validation, signed URL policy, no password logs
- [ ] Video: codec/aspect ratio/no audio/corruption/15 seconds/playback/merge order, capacity and cost limits
- [ ] Operations: separate staging/production, migration/backup/rollback, worker failure handling, privacy/account deletion policy, font licenses
- [ ] User real-device QA and approval before production deployment

## Example first request to Codex
```text
Read AGENTS.md and all five docs: PRD.md, DESIGN.md, DATABASE.md, ARCHITECTURE.md, and TASKS.md.
Inspect the existing repository, briefly show a Phase 1 implementation plan, then proceed.
Preserve the feature priorities and black-and-white retro OS pixel design.
Tell me about any required external service setup. Do not mark features without real integration as complete.
At the end, report how to run it, changed files, test results, and remaining work.
```
