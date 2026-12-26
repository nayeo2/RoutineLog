# Routine Log

Mobile-first PWA foundation for video-verified personal routines. The interface is Korean; implementation and setup notes are English.

## Requirements

- Node.js 22 or later
- npm 10 or later

## Local development

```bash
npm install
copy .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. The entry and authentication screens are UI only until Supabase is configured. No account, session, upload, or verification result is simulated.

## Supabase setup

1. Create a Supabase development project.
2. Copy the project URL and publishable key into `.env.local` as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Set the local app URL as an allowed authentication redirect URL in the Supabase dashboard.
4. Keep `SUPABASE_SERVICE_ROLE_KEY` out of browser code and local commits. It is not needed for the Phase 1 UI.
5. Configure a separate development project and keys before adding database policies or testing real accounts.

Auth routes, profile creation, RLS policies, and protected route behavior are not connected yet. Do not treat the current forms as working authentication.

## Fonts

No font files are bundled. The CSS requests DungGeunMo and Pixel Operator when already installed, then uses system fallbacks. Add self-hosted files only after confirming the exact distributable license and adding its notice.

## PWA behavior

The manifest and original SVG icons are included. The service worker caches only the entry page and app icons; it does not cache authenticated pages, API responses, signed URLs, personal data, or videos. Verify install and offline behavior over HTTPS on real iOS and Android devices before release.

## Commands

```bash
npm run lint
npm run typecheck
npm test
npm run build
```
