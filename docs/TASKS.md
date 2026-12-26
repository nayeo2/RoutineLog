# TASKS — Codex Development Roadmap

All checkboxes below start unchecked. Writing documentation does not mean app development is complete. Keep PRD priorities F01–F43 unchanged. After meeting a phase's completion criteria and reporting test results, proceed to the next phase.

## Phase 1. App foundation and single-user diary (priority 1)
- [x] Inspect repository/runtime, finalize technology stack, initialize project, lockfile, and lint/typecheck/test/build commands
- [x] Mobile app shell, compact Diary/Calendar/Profile tabs, Home/Calendar/Personal Space screens (F01, F02)
- [x] Y2K graph-paper visual tokens, original pixel details, white diary frames, dotted separators
- [x] Binder-style diary shell and original layered isometric miniroom as the Home visual identity
- [x] Keep miniroom base, furniture, decor, character, and speech bubble separately replaceable; no room customization UI
- [x] Add PNG sprite renderer with independent position, scale, z-index, aspect-ratio preservation, and pixelated rendering; integrate supplied room background, laptop, and character assets
- [x] Bundle official Galmuri v2.40.4 WOFF2 and include the full SIL OFL 1.1 notice
- [x] Open Home directly with no active login, registration, logout, session checks, or protected routes
- [x] Persist the short diary memo in browser local storage by local calendar date
- [x] Preserve the private profile schema/RLS migration; keep it disconnected from the active single-user UI
- [x] PWA manifest/service worker, original icons, safe-area layout, install guidance, entry-shell offline fallback
- [x] Verify Home rendering at 320/375/390/393/430/480px in Chrome after the latest UI changes; capture screenshots and confirm no overflow, 2:1 room aspect ratio, three tabs, and Galmuri loaded
- [ ] Verify Calendar/Personal Space and actual iOS Safari/Android devices; Safari is unavailable in the current Windows environment
- [ ] Verify installability and offline behavior on actual iOS and Android devices over HTTPS

**Completion criteria:** Home opens directly; the compact three-tab UI works at 320–480px without horizontal overflow; dated memo text persists locally after reload and is never sent to a server. Verify installability and offline behavior on real devices.

**Phase 1 implementation status:** The active app is single-user and stores only the dated memo in browser local storage. Authentication code was removed from the active tree and remains in Git history. The profile/RLS migration remains private and disconnected. Routine CRUD and video persistence are not implemented. The Home screen uses the approved graph-paper and binder direction with an original layered miniroom. Chrome checks confirmed no horizontal overflow at the listed mobile widths; actual-device PWA checks remain pending.

**Deployment note:** Local `main` is ahead of the available `origin/main` ref; UI changes are not on GitHub. A GitHub-connected deployment will continue serving an older revision until an approved push/deploy occurs. The service worker uses network-first navigation, clears older `routine-log-shell-*` caches on activation, and checks `/sw.js` without the browser HTTP cache. Chrome viewport screenshots are saved in `artifacts/mobile-review/`.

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

**Completion criteria:** Account profile editing, if approved with future authentication, persists after refresh and is isolated from other accounts. The current single-user app opens Home directly.

## Phase 7. Future features (priority 4 / excluded from MVP)
- [ ] Add captions to videos (F41)
- [ ] Edit individual videos (F42)
- [ ] Edit vlogs (F43)

Redesign editing UX/text/file retention/reprocessing costs and implement after approval.

## Deferred: authentication and multi-user backend

- [ ] Approve a secure backend access strategy for the single-user product
- [ ] Restore email authentication, sessions, protected routes, and profile integration from Git history only after approval
- [ ] Apply and verify the private profile/RLS migration before any authenticated database access
- [ ] Keep user videos private and never replace RLS with unrestricted public policies

## Shared pre-release review
- [ ] Code: lint, typecheck, unit/integration/E2E, actual successful production build
- [ ] UX: 320/375/390/430/480px, large text, keyboard/notch, date/status comprehension, modal focus
- [ ] PWA: iOS Safari home screen and Android install/relaunch, HTTPS, offline/local memo behavior
- [ ] Security: cross-user RLS and storage path attacks, no service keys in client bundle, API validation, signed URL policy, no password logs
- [ ] Video: codec/aspect ratio/no audio/corruption/15 seconds/playback/merge order, capacity and cost limits
- [ ] Operations: separate staging/production, migration/backup/rollback, worker failure handling, privacy/account deletion policy, font licenses
- [ ] User real-device QA and approval before production deployment

## Example first request to Codex
```text
Read AGENTS.md and all five docs: PRD.md, DESIGN.md, DATABASE.md, ARCHITECTURE.md, and TASKS.md.
Inspect the existing repository, briefly show a Phase 1 implementation plan, then proceed.
Preserve feature priorities and the current Y2K mini-homepage, Galmuri, graph-paper design.
Tell me about any required external service setup. Do not mark features without real integration as complete.
At the end, report how to run it, changed files, test results, and remaining work.
```
