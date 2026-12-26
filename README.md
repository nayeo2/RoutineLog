# Routine Log

Routine Log is a Korean, mobile-first personal routine diary PWA with an early-2000s Korean mini-homepage visual direction. Its Home screen centers an original, layered isometric pixel-art miniroom and character inside a binder-style diary layout.

## Requirements and local development

- Node.js 22 or later
- npm 10 or later

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The Home diary opens directly. Login and registration routes redirect to Home. Authentication and multi-user support are deferred; their implementation remains in Git history for possible restoration.

## Current data boundary

The daily memo and date-specific routine records are stored in this browser's local storage. Recurrence rules and deleted-occurrence exceptions are local as well. Verification video Blobs and metadata are stored in IndexedDB, never localStorage. Local videos and routine data do not sync or back up. Browser storage can be evicted or removed when site data is cleared. Credentials are not stored by the active UI.

The profile schema migration remains available at `supabase/migrations/20261226000100_initial_profiles.sql`. It keeps row-level security enabled and is not used by the active single-user UI. `.env.example` remains for future backend work; current UI code does not read Supabase environment variables.

## Typography and license

The UI uses the official Galmuri v2.40.4 `Galmuri14.woff2` WOFF2 file locally. The upstream copyright notice and full SIL Open Font License 1.1 text are included at `public/licenses/Galmuri-OFL-1.1.txt`.

The miniroom uses the supplied PNG room background, laptop, and character as independent layers. Each sprite can be positioned, scaled, and stacked independently; room customization is not implemented. See `docs/DESIGN.md` for the sprite handoff specifications.

Phase 2 provides a local weekly routine list, one-time and recurring routine dialogs, failure status/reasons, and single/future deletion scopes. Phase 3 provides camera/gallery video selection, preview and a strict 15-second metadata check, IndexedDB persistence, playback, replacement, and deletion. Success is written only after the saved Blob is read back. MediaRecorder stops at 15 seconds when supported; native capture fallbacks are validated after returning from the camera app. Only MP4, MOV, and WebM are accepted; no automatic trimming or conversion is performed.

New time selections use 00/10/20/30/40/50 minute choices. Existing saved minute values outside those intervals remain selectable in edit mode and are preserved without rounding. Recurring routines show a compact accessible pixel repeat icon after the title.

### Manual mobile video verification

1. On HTTPS, open a pending routine and choose camera recording. Grant camera permission, record, and confirm recording stops at 15 seconds. Cancel once and verify the prior status is unchanged.
2. Choose an existing clip from the gallery. Verify a preview appears and the duration is shown before saving. Try a clip longer than 15 seconds and confirm it is rejected without trimming.
3. Deny camera permission, then try gallery selection. Verify the Korean permission message and that the routine state is unchanged.
4. Save a supported short video, reload the app, and play it. Replace it after confirmation, then delete it after confirmation and verify the routine returns to pending.
5. Test an unsupported/corrupt format and low device storage. Verify a clear error and no false success. Repeat in iOS Safari, Android Chrome, and installed PWAs; native camera picker behavior can differ by OS/browser.

Upstream release: <https://github.com/quiple/galmuri/releases/tag/v2.40.4>

## PWA behavior

The manifest and original SVG icons are included. The service worker caches the app entry and icons only. It does not cache local memo data, personal routine data, videos, or future authenticated responses. Verify installation and offline behavior over HTTPS on real iOS and Android devices before release.

## Commands

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Phase 4 manual checks
- Open the month page at 320, 375, 390, 393, 430, and 480 CSS pixels. Check Sunday-first alignment, selected/today distinction, no horizontal overflow, and safe index tabs.
- Navigate across December/January and February in leap/non-leap years; select dates containing pending, success, and failed records and verify title, local time, failure reason, memo, and existing video playback.
- Reorder two or more clips, refresh, and verify the selected order remains. Delete/replace a clip and verify stale references disappear; a date with no videos has disabled playback.
- On the personal-space page, create daily/weekday/weekend/custom rules, edit title/time/weekdays, delete from today, and confirm a single-occurrence tombstone prevents regeneration. Verify completed historical records remain.
