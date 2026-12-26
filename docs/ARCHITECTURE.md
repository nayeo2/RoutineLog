# ARCHITECTURE — Routine Log PWA

## 1. Current single-user implementation and future services
Routine Log currently has no active authentication, session, protected route, database, or Supabase client. The app opens directly at `/`. Dated memos, routines, recurrence rules, and deletion exceptions use browser localStorage. Original verification video Blobs and metadata use IndexedDB through a storage adapter. Do not put video data or credentials in localStorage.

Authentication and a shared backend are deferred until a secure access strategy is approved. The proposals below describe a future architecture only; do not connect the active UI to them or make database/storage data public.

| Area | Proposal |
|---|---|
| App | Next.js App Router, TypeScript, Tailwind CSS |
| Local single-user state | Browser localStorage for memos/routine records and IndexedDB for video Blobs/metadata, per origin and browser profile; no cross-device sync or backup. |
| Future auth/database/storage | Supabase Auth (email/password), PostgreSQL + RLS, private Storage; deferred |
| PWA | Web App Manifest, Service Worker, HTTPS |
| Web deployment | Vercel |
| Video validation/transcoding/merge | FFmpeg + ffprobe, separate container worker (Cloud Run candidate) |
| Tests | Unit/integration tests and Playwright mobile-viewport E2E |

The diagram below is a future shared-backend architecture. Local IndexedDB verification is active; authentication, remote upload, and server processing are not.

```mermaid
flowchart TD
  A[Mobile PWA] --> B[Next.js app and server API]
  A -->|Authentication / authorized upload| C[Supabase Auth / Private Storage]
  B --> D[PostgreSQL / RLS]
  B --> C
  B --> E[Internal job queue]
  E --> F[FFmpeg video worker]
  F --> C
  F --> D
  A -->|Status lookup| B
```

## 2. Example project structure
```text
routine-log/
  AGENTS.md
  docs/
  src/
    app/
      page.tsx               # direct Home diary
      calendar/
      profile/
      api/
      manifest.ts
    components/
      ui/
      routines/
      calendars/
      video/
      navigation/
    lib/
      db/
      date/
      storage/
      validation/
      video/
    types/
  public/
    icons/
    fonts/
    sw.js
  supabase/
    migrations/
    tests/
  worker/
    Dockerfile
    src/
  tests/
  .env.example
```
Future URLs and route groups may change when authentication is approved. Current pages are `/`, `/calendar`, and `/profile`; `/home` is a compatibility redirect to `/`.

## 3. Separation of responsibilities
- UI: form validation, date selection, lists, video selection/preview, progress status. No secrets or FFmpeg server privileges.
- Current local state: store the dated memo, routine rows, recurrence versions, and deletion tombstones in localStorage. Store original video Blobs and metadata in IndexedDB. Neither is sent to a server or included in service-worker caches.
- Recurrence generation uses a deterministic occurrence key for a series ID and local date. Deletion tombstones prevent a later date lookup from recreating a user-deleted occurrence. Storage writes are per-record keys to avoid replacing an entire database snapshot.
- Local success is allowed only after an IndexedDB write completes and a read-back confirms the Blob and metadata. The routine record then stores the video ID and status together in one localStorage write. A future backend must additionally validate on the server.
- Cross-store mutations use compensation: write a replacement video before relinking the routine, keep the old video until the new routine reference is saved, and restore a deleted video if changing routine status fails. Startup reconciliation removes unreferenced video records older than 24 hours so an in-flight save is not mistaken for an orphan.
- Server layer: session/input/ownership validation, date occurrence generation, transactional status changes/recurrence scope/order changes, signed URLs, and job requests.
- DB: unique keys/foreign keys/constraints, RLS, transactions, job/version state.
- Worker: retrieve job by server-authenticated `job_id`, download from storage, run ffprobe/FFmpeg, write normalized file, conditionally apply completion, and handle failures/cleanup.

## 4. Logical API contract
Implement with server actions or route handlers. These are interface examples; scope every target to the session `user_id`. Return consistent `{code,message,retryable}` errors; do not expose secrets/raw logs. Validate all mutation input schemas.

| Method / path | Role |
|---|---|
| GET `/api/days/:date/routines` | Read date routines in time order (ensure POST first; GET is read-only and uncached) |
| POST `/api/days/:date/ensure` | Create missing recurrence occurrences for date |
| POST `/api/routines` | Add one-time/recurring routine |
| PATCH `/api/routines/:id` | Edit one-time/individual occurrence, scope and version |
| DELETE `/api/routines/:id` | `scope=single` or `from_date`, explicit confirmation |
| POST `/api/routines/:id/failure` | `failure_reason`, `expected_version` |
| POST `/api/routines/:id/reset` | Confirm video removal, then set pending |
| GET `/api/recurrences` | List active recurrences |
| POST `/api/recurrences` | Add recurrence |
| PATCH `/api/recurrences/:id` | `effective_date` and changes |
| DELETE `/api/recurrences/:id` | End after `effective_date` |
| GET `/api/calendar?month=YYYY-MM` | Date-based record summary (ownership filter) |
| POST `/api/routines/:id/video-upload` | Private staging upload authorization and upload ID |
| POST `/api/video-uploads/:id/complete` | Start normalization job, idempotency key |
| GET `/api/video-jobs/:id` | Job status owned by user |
| GET `/api/videos/:id/play` | Expiring private playback URL |
| PUT `/api/days/:date/video-order` | Full array of valid video IDs, `expected_version` |
| GET `/api/days/:date/vlog` | Merge status and playback URL when valid |
| POST `/api/days/:date/vlog` | Create/reuse merge job for current version |
| GET/PATCH `/api/profile` | Read/update profile |
| POST `/api/profile/avatar-upload` | Validate profile upload and connect path |

Invalid dates/times/weekdays/video formats: 400; unauthenticated: 401; unauthorized: 403 or 404 to prevent existence disclosure; state/version conflict: 409; length/size validation: 422/413; job queue outage: retryable error. Never build a path directly from a user-provided filename.

## 5. Video verification flow

### Current device-local flow
1. From a pending or failed routine, the user chooses camera recording or a gallery/file video. When `getUserMedia` and `MediaRecorder` are supported, record with the environment-facing camera and stop the recorder automatically at 15 seconds. Stop camera tracks after recording or cancellation.
2. If the recording API is unavailable, use a video file input with `accept="video/*" capture="environment"`; the operating system may hand off to its camera app. The capture hint and gallery chooser do not guarantee an automatic duration limit, so validate the returned file before saving.
3. Preview the selected video using a temporary object URL. Read `HTMLVideoElement.duration`, require finite duration `> 0` and `<= 15` seconds, and accept MP4, QuickTime/MOV, or WebM only. Reject longer/unknown/corrupt/unsupported media; never trim or convert. Revoke object URLs after replacement/cancel/unmount.
4. Save the original Blob and metadata to IndexedDB. The adapter records `id`, `routineId`, local `date`, `durationSeconds`, source `mimeType`, `sizeBytes`, `createdAt`, and `objectKey`. The key follows `YYYY-MM-DD/safeRoutineId_uuid.extension`; extensions preserve MP4, MOV, or WebM. No Base64 or video Blob goes into localStorage.
5. Read the saved object back and confirm its routine/date/size before writing `verificationVideoId` and `status=success` to the routine record. If the local routine write fails, remove the new Blob and preserve the previous reference/status. A replacement keeps the old Blob until the new reference is saved.
6. Playback loads the stored Blob from IndexedDB. Confirm video deletion; remove the Blob, then reset its routine to pending. When changing a successful routine to failed/pending or deleting a routine, remove its video. Failed cleanup is retried by startup reconciliation after 24 hours. Save/read/delete failures show Korean errors and do not deliberately change status.
7. `navigator.storage.estimate()` is advisory. Reject a clearly insufficient estimate and handle `QuotaExceededError` from the write itself. Browser-managed storage can still be evicted or cleared; it is origin-local, not encrypted by this app, not backed up, and not synced.

### Future Supabase Storage flow (not active)
1. Server verifies routine ownership and state/version, then issues a temporary upload UUID and permission. Upload directly to private staging; do not make buckets public.
2. Complete-upload request is idempotent. Validate object existence/size, file signature, duration/codec/streams with ffprobe. Do not trust an extension or MIME string alone.
3. Normalize with FFmpeg to mobile-compatible H.264 + AAC MP4 after actual device/codec tests. Handle portrait/landscape/rotation and aspect ratio. No server/worker is part of the current single-user implementation.
4. Store under an ownership-scoped path in the private bucket. A DB transaction registers the video and confirms success only after validation/storage. If routine deletion/edit conflicts, discard the result and notify.
5. Expire temporary uploads/unreferenced outputs and clean them up. Upload success alone must not mark a routine successful.

Configure maximum bytes/request frequency/personal storage quota and confirm with user before deployment (example: 50 MiB/video during early development). Set processing time/CPU/memory/temp-disk limits, validate inputs, use safe subprocess argument arrays, and never compose shell strings. Mask personal info/URLs in FFmpeg logs.

## 6. Vlog merge
```text
Click Watch Video
→ Check for active verified videos (disable if none)
→ Is there a COMPLETED file for current input_version?
  YES: issue signed URL and play
  NO: reuse existing PROCESSING job or create a job
→ Worker downloads normalized videos in manifest order
→ Verify matching specs; FFmpeg concat / re-encode if needed
→ Store versioned YYMMDD_TOTAL.mp4 in private daily-vlogs
→ Publish COMPLETED only if job_id and input_version CAS match
→ Poll app status (backoff) or query/play after realtime event
```
- Merge status: `NOT_CREATED → PROCESSING → COMPLETED` or `FAILED`. Retry changes `FAILED` to `PROCESSING`. Input changes reset to `NOT_CREATED`. Recover worker exit/timeouts using leases and limited retries.
- Allow one active job per user/date/composition version. If videos change during a merge, do not publish the stale job result; clean it up.
- Default input is routine-time order. Save manual ordering. Include only active videos belonging to currently successful routines.
- Filename is `YYMMDD_TOTAL.mp4`; physical path is versioned as specified in DATABASE. Apply the same merge contract to a single clip.
- Processing continues if the user leaves the screen. Query server state again on return.
- No captions for body/recording time/routine name. No individual video editing.

## 7. PWA and network
- Manifest: `name`/`short_name` 루틴로그, `start_url` `/`, `scope` `/`, `display` standalone, sky-blue theme and white background, original 192/512px icons and maskable icon. Include Apple touch icon and `viewport-fit=cover`.
- Service worker: versioned static app-shell cache and offline guidance. Do not cache the local diary memo, future authenticated responses, signed URLs, videos, or upload responses. There is no logout flow in current single-user mode.
- Installation guide: in supported environments, use browser installation or iOS share-menu Add to Home Screen. Show based on actual support; do not force installation.
- IndexedDB playback is local and available after reload while origin data remains. Browser storage can be cleared/evicted; offline sync and background upload are not implemented. Verify installation/run/return over HTTPS on actual devices.
- Handle browser file/codec support differences with feature detection and tests. App Store packaging is out of scope.

## 8. Environment variables/deployment
`.env.example` contains variable names and descriptions only. Keep real values gitignored and in deployment secrets.
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: public connection details
- `SUPABASE_SERVICE_ROLE_KEY`: restricted server/worker only (consider least privilege); never in client bundle
- `APP_URL`: auth redirect and deployment host
- `VIDEO_WORKER_URL`, `VIDEO_WORKER_AUTH_SECRET`: internal worker request/authentication (prefer IAM or similar if available)
- `VIDEO_MAX_UPLOAD_BYTES`, `VIDEO_MAX_DURATION_MS` (15000), `JOB_TIMEOUT_SECONDS`
Separate development/staging/production DBs, buckets, auth redirects, and keys. Deploy frontend after migrations, private storage/RLS, and worker. Do not deploy to production/create new paid services without user consent.

## 9. Verification/observability
- Unit: local date/week/month boundaries, leap year, weekday, recurrence edits/deletes, state transitions/order.
- Integration: cross-account RLS, concurrent date lookup, upload success/failure/delete conflicts, duplicate/failing/version-changing jobs, temporary file cleanup.
- Video tests: generated short test clips covering MP4/MOV/WebM when available, exact 15-second boundary, over-limit, corrupt/unsupported files, save/read-back, replacement, delete, and playback. Manual iOS Safari, Android Chrome, and installed-PWA camera/gallery tests remain required.
- Current smoke: direct Home load, local memo persistence by local date, compact tab navigation, and no active login/protected route.
- Future E2E after authentication approval: sign-up → login → add/edit routine → video verification → enter failure → calendar → merge → logout; desktop browser mobile viewport and actual iOS/Android PWA.
- Logs: job ID/error code/processing time/failure rate; never log password/session/video content/signed URL. Finalize personal-data retention and account deletion policy before launch.

## Phase 4 components
- The monthly page reuses `RoutineBoard` for selected-date records, editors, failure reasons, deletion confirmations, and individual-video playback. The weekly strip remains on the diary page only.
- Month cells use local noon dates in a Sunday-first 35/42-cell grid. Routine dots use date snapshots; video dots require a successful routine reference whose IndexedDB record exists.
- Daily clip order is an ID-only localStorage value scoped to a date. Invalid/missing/deleted clips are filtered during resolution. IndexedDB owns all video blobs and playback dialogs own/revoke their object URLs.
- The profile page contains the basic single-user identity and a compact recurrence manager. Rule revisions start at today's local date, update eligible pending non-override occurrences, and preserve completed/failed history.
