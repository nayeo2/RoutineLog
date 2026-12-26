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

**Phase 1 completion record:** The app was initialized as an authentication-free PWA with date-keyed local memo storage, Galmuri14, and the approved graph-paper mini-homepage design. Phase 2 now adds local routine data and date-specific recurrence management. Authentication and the profile/RLS migration remain disconnected; video persistence remains deferred to Phase 3. Actual-device PWA installation/offline checks remain pending.

**Git delivery:** Follow the authorized delivery workflow in AGENTS.md after all Phase 2 checks pass. Never force-push. Chrome viewport screenshots are kept locally in `artifacts/mobile-review/` and are excluded from the implementation commit.

## Phase 2. Dates, recurrence, and routine CRUD (priority 1)
- [x] Local daily-routine and recurrence rule model keyed by independent local-storage records (F04, F05); Supabase/RLS remains disconnected under the single-user decision
- [x] Home weekly calendar, selected/today markers, previous/next week navigation, and date lookup (F06, F07)
- [x] Chronological routine rows with stable tie-breaks (F08, F09)
- [x] 24-hour hour/minute selection, trimmed title validation, weekday recurrence, create/edit/delete dialogs (F10, F11, F12, F13)
- [x] Date-specific recurrence materialization with deterministic per-series/per-date IDs and repeat-lookup duplicate prevention (F14)
- [x] Pending/failed status UI, required failure reason, and confirmed reset to pending; success is disabled until Phase 3 video verification (F15, F16 partial, F17)
- [x] Confirmed single-occurrence deletion tombstones and confirmed deletion from the selected date forward (minimum F27, F37)
- [x] Empty/error states, past record edits, recurrence exceptions, future deletion, and persistence after reload (related to F38)
- [x] Verify routine CRUD, recurrence generation/de-duplication, deletion exceptions, and 320/375/390/393/430px layouts in Chrome

**Completion criteria:** Met for the current single-user local implementation. Recurrence generation works alongside ordinary routines, repeated date lookups keep one occurrence, and deletion exceptions persist. Week/date navigation, chronological ordering, failure reasons, and past edits are verified. The browser profile is the data boundary. Success remains unavailable until private video validation exists.

**Phase 2 implementation status:** Routine and recurrence data are stored locally and do not sync. Recurring rules use versioned date ranges; each generated date has a deterministic key. Single-date deletion writes a tombstone, while future-range deletion ends all matching rule versions and removes created records from that date onward. The runtime does not set success. No database or public access policy was added.

## Phase 3. Video verification (priority 1 + dependent validation)
- [x] Device-local video storage abstraction using IndexedDB; persist original Blob and metadata, preserve MP4/MOV/WebM extension, and use date/routine-scoped object keys (F36)
- [x] Camera recording with MediaRecorder 15-second stop where supported; native capture fallback and gallery/file selection (F18)
- [x] Preview, exact metadata duration/format validation, 15-second rejection without trimming, save/retry/re-record/reselect/cancel, and Korean permission/storage error states (F19, F40)
- [x] Confirm IndexedDB write by reading back Blob and metadata before setting routine success; preserve prior status/reference on cancel, invalid input, or save failure (F20)
- [x] Playback after reload, confirmed replacement/deletion, status reset to pending, routine-video cleanup, and stale orphan reconciliation
- [x] Automated tests for duration boundaries, original-container keys, routine status references, 10-minute new minute choices, and existing saved-time preservation
- [ ] Verify camera/gallery/record/playback on physical iOS Safari, Android Chrome, and installed PWAs
- [ ] Verify video storage behavior and eviction recovery on physical devices/private browsing

**Completion criteria:** Met for the current single-user device-local implementation in automated Chrome checks. Duration is read from decoded media metadata: `duration > 15` is rejected; no tolerance or automatic trim is applied. iOS/Android physical-device verification remains pending. This phase does not add Supabase Storage, remote validation, or video conversion.

## Phase 4. History and recurrence management (priority 2)
- [x] Monthly Sunday-first calendar, today/selected states, month/year navigation, and local-date recurring materialization (F21)
- [x] Selected-date routine/status/failure reason, memo, and individual video lookup/playback (F22, F23, F24)
- [x] Basic single-user profile display (F28)
- [x] Add/edit/delete recurring rules and show daily/weekday/weekend/custom weekday schedules (F25, F26, F27)
- [x] Confirm single-occurrence and future-scope deletion; preserve completed/failed history and prevent regenerated tombstoned dates (F27, F37)
- [x] Empty records and dates with no valid verification videos have explicit states (F38, F39)
- [x] Read/save per-date video order; filter deleted, missing, and invalid routine references (F31)
- [x] Automated month boundary, leap year, recurrence history/deletion, duplicate generation, video order, lint, type, and production build checks
- [ ] Final physical-device video playback compatibility check

**Completion criteria:** Met for automated Chrome and unit checks. Show date history and failure reasons, play individual private clips, preserve completed past history after recurrence edits, clearly state delete scope. The video viewing control is disabled when no valid video exists. Order changes persist after reload. iOS/Android physical device playback remains pending.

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
