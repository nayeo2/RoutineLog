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

Open `http://localhost:3000`. Authentication uses Supabase email/password with cookie-backed sessions. Routine data and video verification are not part of this phase.

## Supabase setup

1. Create a Supabase development project.
2. Copy the project URL and publishable key into `.env.local` as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Set `APP_URL` in `.env.local` and allow `http://localhost:3000/auth/callback` in the Supabase authentication redirect URL list.
4. Apply `supabase/migrations/20261226000100_initial_profiles.sql` to the development project using the Supabase CLI or SQL Editor. This migration creates the private profile row on Auth user creation and restricts profile reads/updates with RLS.
5. Keep `SUPABASE_SERVICE_ROLE_KEY` out of browser code and local commits. Phase 1 does not need this key.

The `/home`, `/calendar`, and `/profile` pages verify the signed-in user server-side. Supabase Auth session cookies are refreshed by the Next.js Proxy. New profiles are created by a database trigger. Authentication forms show retry guidance without exposing provider errors or credentials.

The migration is version controlled but is not automatically applied to a Supabase project during build or development-server startup.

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
