# ARCHITECTURE — Routine Log PWA

## 1. Current single-user implementation and future services
Routine Log currently has no active authentication, session, protected route, database, or storage client. The app opens directly at `/`. The dated memo, daily routines, recurrence rule versions, and deletion exceptions are stored in browser local storage. Do not place videos or credentials in local storage.

Authentication and a shared backend are deferred until a secure access strategy is approved. The proposals below describe a future architecture only; do not connect the active UI to them or make database/storage data public.

| Area | Proposal |
|---|---|
| App | Next.js App Router, TypeScript, Tailwind CSS |
| Local single-user state | Browser local storage, per-browser profile; daily routines and recurrence records are date keyed and do not sync. The no-sync boundary is documented here, not shown as extra Home copy. |
| Future auth/database/storage | Supabase Auth (email/password), PostgreSQL + RLS, private Storage; deferred |
| PWA | Web App Manifest, Service Worker, HTTPS |
| Web deployment | Vercel |
| Video validation/transcoding/merge | FFmpeg + ffprobe, separate container worker (Cloud Run candidate) |
| Tests | Unit/integration tests and Playwright mobile-viewport E2E |

The diagram below is a future architecture. Do not use it to imply that authentication, video upload, or processing is currently active.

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
- Current local state: store the dated diary memo, routine rows, recurrence versions, and deletion tombstones in local storage. Do not send them to a server or include them in service-worker caches.
- Recurrence generation uses a deterministic occurrence key for a series ID and local date. Deletion tombstones prevent a later date lookup from recreating a user-deleted occurrence. Storage writes are per-record keys to avoid replacing an entire database snapshot.
- Success is not a client-settable local state. Phase 2 exposes pending and failed only; success requires a future private upload and server validation transaction.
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
1. After the user selects success, accept a file or camera input. For example, separate camera input `accept=video/* capture=environment` and gallery input `accept=video/*`. Behavior varies by browser; verify on actual devices. If using the camera API optionally, include HTTPS, permission, and track cleanup handling.
2. Preview with a local object URL and check duration from metadata. Explain if duration is over 15 seconds/unknown or format invalid. Revoke object URL on selection change/cancel.
3. Server verifies routine ownership and state/version, then issues a temporary upload UUID and permission. Upload directly to private staging to avoid large web-server requests. UI supports upload progress/failure/retry.
4. Complete-upload request is idempotent. Validate actual object existence/size, file signature, and duration/codec/streams with ffprobe. Do not trust temporary extension/MIME.
5. Actually normalize with FFmpeg to mobile-compatible H.264 + AAC MP4. Convert or return a clear error for iOS MOV/HEVC, Android MP4/WebM, depending on support. Handle portrait/landscape/rotation metadata and preserve aspect ratio. Add silent audio stream to silent videos. Example output: 720×1280, 30fps, yuv420p, SAR 1:1, AAC 48kHz stereo, letterbox/pillarbox, faststart. Adjust resolution/size after real testing.
6. Store at `userId/YYYY-MM-DD/routineId_uuid.mp4`. In a DB transaction register video, confirm success, clear old failure reason, and increment merge version. If routine delete/edit conflicts, discard result and notify.
7. Expire temporary uploads/unreferenced outputs and clean them up. Upload success alone must not mark a routine successful.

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
- Offline video storage/background upload/automatic sync are outside MVP. If the app is interrupted, guide resume or reselect. Verify installation/run/return over HTTPS on actual devices.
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
- Video tests: authorized short test clips covering portrait/landscape, multiple containers, no audio, 15-second boundary, corrupt files, playback, and order.
- Current smoke: direct Home load, local memo persistence by local date, compact tab navigation, and no active login/protected route.
- Future E2E after authentication approval: sign-up → login → add/edit routine → video verification → enter failure → calendar → merge → logout; desktop browser mobile viewport and actual iOS/Android PWA.
- Logs: job ID/error code/processing time/failure rate; never log password/session/video content/signed URL. Finalize personal-data retention and account deletion policy before launch.
