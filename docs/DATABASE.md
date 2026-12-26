# DATABASE — PostgreSQL / Supabase Design Proposal

## 1. Shared rules
- UUID primary keys; `date` for dates, `time without time zone` for routine times, and `timestamptz` for creation/update/recording timestamps. Default user timezone is the IANA timezone `Asia/Seoul`.
- Every user-owned table has `user_id` and RLS for SELECT/INSERT/UPDATE/DELETE based on `auth.uid()`. Set both `WITH CHECK` and `USING`; deny `anon`. `profiles.id = auth.users.id`.
- Prevent cross-user references through composite `(id,user_id)` foreign keys or server validation. Version schemas/policies with migrations.
- Use a row version or `updated_at` for optimistic locking. Restrict clients from arbitrarily updating state, paths, or job state; handle those through server functions only.
- Enums: `routine_status = pending | success | failed`; `vlog_status = NOT_CREATED | PROCESSING | COMPLETED | FAILED`.
- The tables/policies below are a proposed implementation schema; Codex must write actual SQL migrations and tests.

### Current single-user local mapping

The active UI remains authentication-free and does not connect to Supabase. Daily routine rows, recurrence rule versions, deletion tombstones, and dated memos remain in browser localStorage under independent keys. Video Blobs and their metadata are stored in the `routine-log-private-videos` IndexedDB database. The routine record stores only a `verificationVideoId`, never a Blob or Base64 data. A routine is set to `success` only after the IndexedDB write is read back and confirmed. The database schema and RLS policies below remain a future backend proposal; RLS stays enabled and no public storage policy is introduced.

Local video metadata fields are `id`, `routineId`, `date`, `durationSeconds`, `mimeType`, `sizeBytes`, `createdAt`, and `objectKey`. The logical object key is `YYYY-MM-DD/safeRoutineId_uuid.extension`; the extension follows the original MIME container (`mp4`, `mov`, or `webm`). Routine IDs are sanitized only for the key segment; the metadata retains the exact routine ID. The `videos` object store has a non-unique `routineId` index to support replacement and cleanup.

Browser storage is per origin and device profile, not encrypted by this app, not backed up, and not synced. Quota estimates are advisory; writes still handle `QuotaExceededError`. Site-data clearing, private browsing, device loss, or browser eviction can remove local videos. The future Supabase design must use a private bucket, authenticated ownership checks, and RLS-protected metadata; never expose unrestricted public writes.

## 2. Data model

### profiles
| Field | Type | Constraint |
|---|---|---|
| id | uuid | PK, FK to auth.users |
| display_name | text | not null, default user name |
| avatar_path | text nullable | private bucket path |
| timezone | text | default Asia/Seoul |
| created_at, updated_at | timestamptz | not null |

### recurring_routines (recurrence rule versions)
| Field | Type | Constraint |
|---|---|---|
| id | uuid | PK (rule version ID) |
| user_id | uuid | FK to profiles |
| series_id | uuid | logical recurring routine ID, shared across versions |
| title | text | nonempty after trim |
| scheduled_time | time | 24-hour, minute precision |
| weekdays | smallint[] | 0=Sunday … 6=Saturday, unique, 1–7 values |
| start_date | date | inclusive |
| end_date | date nullable | inclusive; null means ongoing |
| created_at, updated_at | timestamptz | not null |

Do not allow overlapping valid periods for the same `series_id` (constraint/transaction). When editing a recurrence, end the old version the day before the effective date and create a new version starting on that date. If changing at the rule's start date, update or delete the old version while preserving FK integrity. The management screen lists only active rules. Keep old versions linked to past records. Ownership of `series_id` is fixed to the user.

### daily_routines
| Field | Type | Constraint |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | FK to profiles |
| recurring_routine_id | uuid nullable | FK to recurring_routines version |
| series_id | uuid nullable | recurrence occurrence identifier |
| routine_date | date | user's local date |
| scheduled_time | time | scheduled time |
| title | text | rule snapshot at creation |
| status | routine_status | default pending |
| failure_reason | text nullable | required when failed (proposed) |
| completed_at | timestamptz nullable | when success is confirmed |
| is_override | boolean | whether individually edited |
| deleted_at | timestamptz nullable | soft delete/tombstone (user deletion) |
| suppressed_by_rule | boolean | default false; excluded by rule change |
| created_at, updated_at | timestamptz | not null |

- Unique `(user_id, series_id, routine_date)` where `series_id` is not null; includes deleted rows. Allow one-time routines with the same time/title.
- If not failed, `failure_reason` must be null; if not success, `completed_at` must be null. Enforce video existence in the server status-transition transaction.
- Set `is_override = true` on an individual edit; automatic recurrence updates must not overwrite it.
- Exclude deletion tombstones from ordinary reads and always consider them when generating occurrences.

### routine_videos
| Field | Type | Constraint |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | FK to profiles |
| daily_routine_id | uuid | composite ownership FK |
| storage_path | text | normalized MP4, unique |
| duration_ms | integer | 1–15000 |
| captured_at | timestamptz nullable | only when actual recording time can be verified |
| sort_order | integer nullable | manual order; routine-time order by default |
| content_type | text | video/mp4 |
| created_at, updated_at | timestamptz | not null |
| deleted_at | timestamptz nullable | excludes replaced/old videos |

MVP allows one active video per routine: partial unique `(daily_routine_id)` where `deleted_at is null`. Replacing a video marks the old one deleted, activates the new one, and confirms status in one transaction. Do not register an active row here before upload validation. Save order transactionally for a date's video list, validating ownership and duplicates/omissions.

### daily_vlogs
| Field | Type | Constraint |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | FK to profiles |
| vlog_date | date | local date |
| status | vlog_status | default NOT_CREATED |
| input_version | integer | increment when video composition changes |
| output_version | integer nullable | completed version |
| storage_path | text nullable | currently valid merged file |
| job_id | uuid nullable | current job ID |
| error_code, error_message | text nullable | safe summary for user |
| created_at, updated_at | timestamptz | not null |

Unique `(user_id, vlog_date)`. Playback when `COMPLETED` requires `output_version=input_version` and a valid private file. Increment `input_version` and set `NOT_CREATED` when the video list/order/default time sort changes.

### video_jobs (internal job tracking)
| Field | Type | Constraint |
|---|---|---|
| id | uuid | PK, job/idempotency key |
| user_id | uuid | job owner |
| kind | text | NORMALIZE or MERGE |
| daily_routine_id / daily_vlog_id | uuid nullable | reference appropriate to kind |
| target_version | integer nullable | composition version for merge |
| input_manifest | jsonb | validated video paths and order |
| state | text | queued, running, succeeded, failed |
| attempts | integer | default 0 |
| lease_until | timestamptz nullable | deduplication/recovery |
| error_code | text nullable | internal tracking; no secrets |
| created_at, updated_at | timestamptz | not null |

Server changes only. Allow at most one active merge job for a vlog/version. Recover worker shutdown/timeouts based on lease expiration. Do not expose internal job details/raw logs in the user UI.

## 3. Recurrence occurrence handling
1. Validate authenticated user and date.
2. Select all rule versions matching the date, weekday, and `start_date`/`end_date` range.
3. Insert occurrences for applicable `series_id`s. Ignore conflicts; do not recreate existing rows, whether deleted or not.
4. Read occurrences and one-time routines in time order with `deleted_at is null AND suppressed_by_rule = false`.
5. Use unique constraint plus upsert/transaction to prevent duplicates under concurrent reads too.

Example: if Thursday already has one ordinary routine, still create three Thursday recurring routines. A deleted recurring occurrence is not recreated because its tombstone remains. For monthly history lookup, process recurrence for the requested dates; do not generate an unbounded full month.

### Change scope
- This occurrence only: update snapshot and set override, or soft delete. Do not change the source rule.
- Change rule from selected date onward: split the version at that date. Adjust only already-created future pending, non-override occurrences. Hide excluded weekdays with `suppressed_by_rule=true`; if the weekday is added back, restore to false and update snapshot only when the occurrence is not user-deletion tombstoned. Preserve past/success/failed/override rows.
- Delete this and future occurrences: end the rule the day before selected date, soft-delete later generated occurrences (within the user-confirmed scope), and invalidate related videos/vlogs. Preserve earlier occurrences.
- Delete from recurrence management: end from today onward by default. Re-adding an already-ended routine creates a new `series_id`.
- Include future-created rule versions so they cannot conflict with a range deletion/change.

## 4. State transitions and storage transactions
- `pending → failed`: validate reason, then update record.
- `pending/failed → success`: private upload → server ffprobe/FFmpeg validation and MP4 storage complete → register active video, confirm success, clear `failure_reason`, and increment vlog `input_version`.
- `success → failed/pending`: after user confirmation, mark active video deleted, change state, and invalidate merged vlog. Physically delete file in an internal task after commit.
- State transitions/deletion/video replacement/reordering are single transactions. Upload and DB can fail independently, so clean up expired temporary and unreferenced files.
- On merge completion, compare starting `input_version` and `job_id` (CAS). Do not publish a result if they differ.

## 5. Storage and indexes
Private buckets: `routine-staging`, `routine-videos`, `daily-vlogs`, `avatars`.
- staging: `userId/date/uploadId.actualExtension` (short retention)
- routine-videos: `userId/YYYY-MM-DD/routineId_uuid.mp4`
- daily-vlogs: logical filename `userId/YYYY-MM-DD/YYMMDD_TOTAL.mp4`. To prevent races, store actual server objects under `userId/YYYY-MM-DD/v{input_version}/YYMMDD_TOTAL.mp4` and publish the current version through the DB reference.
- avatars: `userId/avatar_uuid.extension`
- Verify ownership before issuing short-lived signed URLs. Client may write only to its own staging/authorized upload. Only server may store normalized/merged files.
- Indexes: `daily_routines(user_id,routine_date,scheduled_time)`, `recurring_routines(user_id,start_date,end_date)`, `routine_videos(user_id,daily_routine_id)`, `daily_vlogs(user_id,vlog_date)`, `video_jobs(state,lease_until)`.
- Account deletion and file retention periods require a separate policy decision. RLS tests must cover unauthorized paths, cross-account paths, and cross-owner FK attacks.

## Phase 4 local persistence
- Monthly calendar state is derived from local date keys and existing routine records. Calendar lookup calls the idempotent date ensure operation only for visible month dates.
- Custom video order uses `routinelog:v1:video-order:YYYY-MM-DD` and stores only an array of video IDs. The IndexedDB store remains the source of video blobs and metadata.
- Recurrence rule edits split the existing version at the effective local date. Rule deletion ends active versions at the previous date and removes only pending generated occurrences; success/failed records and single-date suppression tombstones remain preserved.
