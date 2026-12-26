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

The short daily memo is stored in this browser's local storage under a local-date key. It is not sent to a server and is not included in the service-worker cache. Routine CRUD and video storage are not implemented yet. Do not store videos or credentials in local storage. Do not expose database or storage access publicly.

The profile schema migration remains available at `supabase/migrations/20261226000100_initial_profiles.sql`. It keeps row-level security enabled and is not used by the active single-user UI. `.env.example` remains for future backend work; current UI code does not read Supabase environment variables.

## Typography and license

The UI uses the official Galmuri v2.40.4 `Galmuri14.woff2` WOFF2 file locally. The upstream copyright notice and full SIL Open Font License 1.1 text are included at `public/licenses/Galmuri-OFL-1.1.txt`.

The miniroom uses the supplied PNG room background, laptop, and character as independent layers. Additional furniture and decor can be added without changing the renderer. Each sprite can be positioned, scaled, and stacked independently; room customization is not implemented. See `docs/DESIGN.md` for the sprite handoff specifications.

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
