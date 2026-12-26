# DESIGN — Routine Log / Y2K Mini-home Diary

## 1. Direction

Use a minimalist early-2000s Korean mini-homepage mood for a personal routine diary. Treat the supplied reference as visual direction: pastel sky-blue graph paper behind a white binder-style diary frame, compact retro menu tabs, and a cozy isometric pixel-art miniroom as the main identity. Create original brand elements, room art, character, furniture, and icons; do not reproduce a specific service's screen, logos, copy, or proprietary assets. The reference is a direction for individual visual elements and composition, never a flattened application screenshot.

### Color tokens

| Token | Value | Use |
|---|---|---|
| `--paper` | `#FFFFFF` | Diary pages and dialog surfaces |
| `--ink` | `#000000` | Main text, icon strokes, fine borders |
| `--sky` | `#BCE3FA` | Graph-paper base, selected tab/date, gentle emphasis |

Use black text on the sky-blue accent. Build the graph pattern from thin, low-contrast lines. Keep other colors out of interface chrome; user photos and videos retain their source colors.

## 2. Typography

- Use the official Galmuri v2.40.4 `Galmuri14.woff2` locally for all Korean and English interface text, numbers, buttons, navigation, and dialogs.
- Galmuri14 is a regular static face; the official release lists Galmuri11 Bold as a separate family. Keep Galmuri14 primary and allow subtle CSS synthetic weight (`font-synthesis: weight`, 500/700 where needed).
- Include `public/licenses/Galmuri-OFL-1.1.txt`, which contains the upstream copyright notice and the complete SIL Open Font License 1.1 text.
- Use 16px or larger for main Korean copy and form content, 14px or larger for supporting copy, and at least 13px for compact tab labels. Allow line wrapping and user zoom.
- Use the system sans-serif fallback only when Galmuri cannot render a glyph. Do not use DungGeunMo or Pixel Operator.

## 3. Layout

- Keep top binder dots about 9px apart and increase the main frame and binder outline by about 1px from the original 1px treatment.

- Mobile first at 320–480px. Center the same diary application on wider displays, with its content frame capped at 880px.
- Use a pastel sky-blue graph-paper page, a white binder frame with visible ring details, and an inset white diary sheet.
- Prefer thin solid borders and dotted separators. Small rounded frame corners are acceptable; avoid heavy shadows and large ornamental panels.
- Keep touch targets at least 44×44 CSS px, preserve top/bottom safe areas, and prevent horizontal overflow.
- Respect reduced-motion preferences and maintain visible keyboard focus.

## 4. Components

| Element | Rule |
|---|---|
| Mini-home header | Original ROUTINE.LOG wordmark and a short Korean diary label |
| Miniroom counter | Compact local-date `TODAY monthday | TOTAL year` directly below the miniroom caption; this is a date display, not visitor tracking. |
| Diary index tabs | Three compact vertical index tabs attached to the right frame edge, ordered diary, calendar, personal space. Active white, inactive sky blue; 42px rail at 320-480px. |
| Diary frame | White surface with a fine border, short header, dotted dividers, and generous Korean line height |
| Dialog/window | White, lightly outlined, title strip separated by a dotted line; use for future routine forms and confirmations |
| Pixel icon | Original small grid artwork with crisp edges; do not trace source-service icons |
| Miniroom scene | Supplied cozy isometric pixel-art room; central visual identity on Home; preserve the 2:1 background aspect ratio at every viewport |
| Room layers | Use separate PNG sprites for room background, furniture, decor, character, and speech bubble. Each layer has independent percentage position, width/scale, and z-index. Keep crisp pixel edges with pixelated image rendering. |
| Weekly routine board | Seven compact date buttons with week navigation, a visible today marker, selected-date fill, chronological routine rows, and an always-available add action |
| Recurring routine marker | Small monochrome pixel repeat icon directly after the title with a 2–4px gap; no badge, background, border, separate column, or extra padding. Provide an accessible label. |
| Local memo and routines | Persist locally by date; keep storage-location text out of the Home screen |
| Empty state | Brief Korean explanation without claiming that routine or video features already work |

## 5. Screens

### 5.1 Home / diary

- The app opens directly to Home at `/`.
- Show a navigable Sunday–Saturday week strip, a compact date-specific routine list, and a short diary memo.
- Feature the layered miniroom and original character above the weekly strip. Keep the room non-interactive until room customization is approved.
- Do not surround the room with an extra card, title, caption, or decorative copy. Keep memo input and local persistence while omitting storage-location copy from the active UI.
- Store memo text in browser local storage by local calendar date. Do not send it through a network request or cache it in the service worker.
- Keep an explicit empty state and compact add action for dates with no routines.
- Use native compact retro dialogs for routine edit, recurrence scope, status, video capture/selection, preview, replacement, playback, and deletion confirmation.
- Offer new time choices at 10-minute intervals while preserving existing off-interval saved times unchanged during edits.
- Use a minimal retro camcorder panel. Keep the video source, metadata, retry, cancel, and storage errors visible without adding unrelated decorative sections.
- Set success only after an IndexedDB video Blob and metadata are confirmed readable.

### 5.2 Calendar

- Show the current local month in a seven-column Sunday–Saturday grid.
- Highlight today's date using sky-blue fill and a visible border.
- Explain when there are no locally stored routine records.

### 5.3 Personal space

- Describe the current single-browser storage boundary.
- Do not show account email, sign-in, sign-up, or logout controls.
- Do not imply that browser data or videos are synced or backed up.

## 6. Accessibility and review

- Use semantic landmarks and headings, accessible names for icon links, `aria-current` for tabs, and `aria-pressed` for selectable dates.
- Keep keyboard focus visible and support 200% zoom without clipping Korean text.
- Review at 320, 375, 390, 430, and 480px, with large text, keyboard, safe areas, and reduced motion.
- Keep status and row action controls at least 44×44 CSS px when tightening routine row spacing.
- Test Galmuri Korean glyph coverage and line wrapping on real mobile browsers.

## 7. Miniroom asset handoff

The supplied assets are in `public/assets/miniroom/`: `room-base.png` (1774×887 RGB), `laptop.png` (1536×1024 RGBA), and `character.png` (1312×1199 RGBA). The manifest uses each as an independent layer. Additional separate furniture or decor sprites can use tightly cropped PNG RGBA canvases with transparent bounds and no baked-in text. Match the scene's logical pixel grid and upscale artwork only by integer factors with nearest-neighbor resampling. The room background can be opaque. Scene positions, scaling, and z-index belong in the manifest rather than baked into artwork.

## Phase 4 screen rules
- The monthly grid is Sunday-first, compact, and uses the current white/sky palette. Today receives a dotted outline, selected date receives the sky fill, and tiny monochrome marks distinguish routine and valid video records.
- Selected-date history reuses the routine rows, 44px actions, Galmuri14, and retro dialogs from the diary page. Memo and clip order stay compact under the list.
- The personal-space page shows a minimal local profile identity and recurrence rules with scheduled time, Korean weekday grouping, edit, and delete actions. Rule dialogs use the existing border, spacing, and time controls.
