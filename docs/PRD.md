# PRD — Routine Log

- Document date: 2026-12-26
- Target: mobile-only PWA (iOS/Android browsers and home-screen installation)
- Language: Korean
- Core flow: create a routine → perform it → verify by video or record a failure → date-based history → daily vlog
- Current product mode: one person uses one browser profile on one device. Store current text data locally until a secure backend access strategy is established. Do not expose routine data or videos through public database/storage access.
- Social feeds, sharing, gamification, and notifications are out of scope for now.

## 1. Feature priorities (keep the original order)
1 = highest priority, 2 = core expansion, 3 = follow-up basics, 4 = future video editing. Development order may change according to dependencies, but do not change priorities.

| ID | Feature | Priority |
|---|---|---:|
| F01 | Basic mobile project layout | 1 |
| F02 | Compact Diary/Calendar/Profile menu tabs | 1 |
| F03 | User login (deferred; not in the current single-user flow) | 1 |
| F04 | Date-based routine data structure | 1 |
| F05 | Recurring routine data structure | 1 |
| F06 | Home weekly calendar | 1 |
| F07 | Date selection and date-based routine lookup | 1 |
| F08 | Routine list | 1 |
| F09 | Sort routines by time | 1 |
| F10 | Add a routine | 1 |
| F11 | Edit a routine | 1 |
| F12 | Delete a routine | 1 |
| F13 | Set recurrence weekdays | 1 |
| F14 | Generate date-based routines from recurring routines | 1 |
| F15 | Default to incomplete status | 1 |
| F16 | Change success/failure status | 1 |
| F17 | Enter failure reason | 1 |
| F18 | Record/select video | 1 |
| F19 | Upload and store video | 1 |
| F20 | Mark success after video upload completes | 1 |
| F21 | Monthly calendar | 2 |
| F22 | View date-based completion history | 2 |
| F23 | View date-based failure reasons | 2 |
| F24 | View date-based routine videos | 2 |
| F25 | Recurring routine management page | 2 |
| F26 | Edit recurring routines | 2 |
| F27 | Choose recurring routine deletion scope | 2 |
| F28 | View profile | 2 |
| F29 | Edit profile name | 3 |
| F30 | Edit profile photo | 3 |
| F31 | Manage video order per routine | 2 |
| F32 | Merge a day's videos | 2 |
| F33 | Manage merged video status | 2 |
| F34 | Play merged video | 2 |
| F35 | Logo/Start screen | 3 |
| F36 | Video filename/storage path rules | 1 |
| F37 | Delete confirmation dialog | 2 |
| F38 | Empty routine screen | 2 |
| F39 | Handle dates without videos | 2 |
| F40 | Validate the 15-second video limit | 2 |
| F41 | Add captions to videos | 4 |
| F42 | Edit individual videos | 4 |
| F43 | Edit vlogs | 4 |

Privacy, date consistency, PWA installation, error handling, and accessibility remain mandatory. Authentication and multi-user support are deferred by the current product decision. Keep F37/F38/F40 at their stated priorities, and include minimum safeguards when implementing related deletion/upload features.

## 2. Current single-user mode and deferred authentication
- Open the Home diary directly at `/`. There is no start, login, registration, logout, session, or protected-route flow in the active UI.
- Store the dated memo and Phase 2 routine/rule records in this browser's local storage. They do not sync between devices; keep that storage detail in technical documentation rather than extra Home copy. Keep videos out of local storage.
- Do not store video content in localStorage. Store device-local Blobs in IndexedDB for the current single-user mode; videos do not sync or back up. Future Supabase Storage must remain private with ownership checks and RLS.
- Preserve the existing email/password Supabase implementation in Git history. Reintroduce authentication and multi-user features only in a later approved phase.
- Keep database RLS enabled. Do not create public policies or public storage access as a shortcut for the current single-user mode.

## 3. Home
### 3.1 Weekly calendar
- Show today's date at the top (for example, 2026년 8월 12일) and one Sunday–Saturday week.
- Visually distinguish today from the selected date: outline/marker for today, sky-blue fill for selection. Select today initially.
- Tapping a date loads routines for that date. Previous/next week navigation is a suggested feature and should be included for date browsing convenience.
- Allow past/future lookup. For a date, generate only missing recurring occurrences (also generate them when ordinary routines already exist).
- In single-user mode, materialize a recurrence occurrence under a deterministic series ID and local-date key, and keep a suppression tombstone when one occurrence is deleted. A date lookup must be idempotent.

### 3.2 Routine list
- Sort by ascending time; use creation order/ID as a stable tie-breaker for equal times.
- Row: time | content | status (success/failure/incomplete) | ⋮.
- If empty, show a centered add button. Keep an add entry available when the list is not empty too.
- ⋮ menu: edit, delete. Row selection and the status button are independent actions.
- Distinguish loading, error, and empty states. Show failure reasons on the history screen.

### 3.3 Add/edit/delete
- Use a white mini-homepage diary dialog with thin borders and dotted separators for future editing.
- Time: 24-hour `HH:mm`, with new-selection minute choices every 10 minutes (`00`, `10`, `20`, `30`, `40`, `50`). Preserve a saved off-interval minute unchanged while editing; never round it automatically. Validate the stored time.
- Content: title is required; reject a title that is empty after trimming whitespace.
- Allow recurrence and multiple weekday selections from Sunday to Saturday. At least one weekday is required when recurrence is enabled. Quick options for every day/weekdays/weekends are optional.
- One-time add: create a `pending` routine on the selected date. Recurring add: create a recurrence rule starting on the selected date and create an occurrence if the selected date matches a weekday. If not, explain that occurrences start on the next matching date.
- Edit: title and time. Offer weekday editing only for recurring routines. Past status/content/time can be edited.
- By default, editing a recurring occurrence changes only that occurrence's title/time (an individual exception). Separate and clearly confirm weekday changes as a recurrence-rule change from the selected date onward. Recurrence edits in Profile apply from today onward by default. Never automatically overwrite completed past records.
- Delete: show a confirmation dialog. For a recurring routine, choose `이 일정만 삭제` or `이 일정 및 이후 일정 삭제`. Cancel makes no changes.
- Explain the impact on that routine's verification video/vlog. Confirm that deleting a future range may also delete later records that have already been created.

### 3.4 Change status/verification
- Internal states: `pending`, `success`, `failed`. New routines are `pending`.
- Status button → choose success/failure. Existing records can also be changed (including reverting to incomplete when needed, with confirmation).
- Success → choose camera recording or gallery → validate format and metadata duration → preview → save, record/select again, or cancel.
- Maximum one video of 15 seconds. MediaRecorder stops at 15 seconds when supported; native camera/file pickers may not expose a duration limit, so validate returned metadata before save. A duration above 15 seconds is rejected without trimming.
- In the current single-user mode, store the original Blob and metadata in IndexedDB, read it back, then update the routine reference and set `success`. On permission denial, cancellation, unsupported format, excessive length, quota/storage failure, or an unconfirmed write, preserve the prior routine status and video reference.
- Failure → enter reason → save → set `failed`. A reason is recommended as required; cancellation preserves the existing state.
- Playback reads the associated IndexedDB Blob. Confirm replacement/deletion; deleting the verification video resets the routine to `pending`. Changing to `failed`/`pending` removes the associated verification video. Routine deletion removes associated videos; a startup reconciliation cleans stale orphan Blobs.
- Device-local video storage does not sync or back up. Storage is browser-managed and can be evicted or removed with site data. Do not imply cloud privacy controls or durable backup.

## 4. Calendar
- Show the current month by default, a Sunday–Saturday grid, and previous/next month navigation. Emphasize today and the selected date.
- Allow date-based history lookup. List by time and show status and failure reason. Past editing matches Home.
- At the top of selected-date details, show a Watch Video button, followed by a description/routine list.
- Date with no videos: disable the button and show `저장된 인증 영상이 없어요.`
- Support individual playback and ordering for each routine video. Default order is routine time, then stable order for ties. Save user reorderings.
- Watch Video: play a valid merged file if one exists; otherwise request creation. If `PROCESSING`, show `브이로그 생성 중…`; if `FAILED`, explain the cause and offer retry; if `COMPLETED`, play. Prevent duplicate clicks while a job is active.
- Merge only valid videos for routines in the success state. Adding/deleting/replacing/reordering a video invalidates the old merged file and creates a new version. Server jobs may continue independently when the user changes dates.

## 5. Personal space and deferred account profile
- The current `내 공간` page explains the single-browser storage boundary. It does not show account details or authentication controls.
- Profile photo/name/email editing and account logout are deferred with authentication.
- Recurring routine management: add recurring routine at the top; show time/content/weekdays/⋮. Recurrences added in Profile start today by default.
- Weekday labels: every day, every weekday, every weekend, every Monday and Tuesday, etc.
- Use edit/delete dialogs. Preserve records before today when a recurrence ends. Clearly show the effective scope of changes.

## 6. Video vlog
- Original/normalized file: `userId/YYYY-MM-DD/routineId_uuid.mp4` (normalized final file). Store the original temporary upload separately using its actual format extension.
- Merged file: `userId/YYYY-MM-DD/YYMMDD_TOTAL.mp4` (dedicated merged-video bucket; see DATABASE/ARCHITECTURE for active-version path policy).
- MVP merges actual videos only. Do not implement captions/video editing.
- Future caption specification: `{user name}의 하루`, `YYYY.MM.DD`, actual recording time (never invent one if unknown), and routine name. Routine-specific captions such as `08:00\n기상` at the center of the video are for a future phase.

## 7. Shared acceptance criteria
- Main tasks can be completed on a portrait mobile screen without horizontal scrolling.
- Account B cannot read or modify Account A's routines/videos, including by direct URL/API access.
- Repeated visits to recurrence dates do not create duplicates; deleted occurrences are not recreated.
- Record consistency survives failures/cancellations/retries, and only valid videos are used for success/vlogs.
- Verify installation, camera/gallery, and playback on real iOS/Android devices. Explain support limitations in the UI.
- Offline, provide the app shell and connection status; account data changes/uploads require a network for MVP. Offline synchronization is out of scope.

## Phase 4 local behavior
- The monthly calendar opens on the current local month and supports month navigation across years. Dates use a Sunday-first grid, distinguish today from the selection, and show indicators only for stored routine records and valid success-video references.
- A selected date reuses the weekly routine board's date-record actions without showing its weekly strip. Historical titles, times, statuses, failure reasons, memo, and individual IndexedDB clips remain available. Per-date clip order is stored as small video IDs in localStorage; the video Blobs remain in IndexedDB.
- The profile page displays a single-user mini-home identity and manages recurring rules. Rule edits apply from the current local date; generated pending rows are reconciled idempotently while completed/failed history and edited exceptions remain intact.
- Deleting a single recurring occurrence persists its suppression key. Deleting from a date onward closes the rule and removes future pending rows; already completed or failed records are retained.
