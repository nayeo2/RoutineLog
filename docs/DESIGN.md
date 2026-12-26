# DESIGN — Routine Log / Y2K Mini-home Diary

## 1. Direction

Use a minimalist early-2000s Korean mini-homepage mood for a personal routine diary. Treat the supplied reference as visual direction: pastel sky-blue graph paper behind a white diary frame, compact retro menu tabs, pixel details, and familiar Korean web diary dialogs. Create original brand elements and icons; do not reproduce a specific service's screen, logos, copy, or proprietary assets.

### Color tokens

| Token | Value | Use |
|---|---|---|
| `--paper` | `#FFFFFF` | Diary pages and dialog surfaces |
| `--ink` | `#000000` | Main text, icon strokes, fine borders |
| `--sky` | `#BCE3FA` | Graph-paper base, selected tab/date, gentle emphasis |

Use black text on the sky-blue accent. Build the graph pattern from thin, low-contrast lines. Keep other colors out of interface chrome; user photos and videos retain their source colors.

## 2. Typography

- Use the official Galmuri v2.40.4 `Galmuri14.woff2` locally for all Korean and English interface text, numbers, buttons, navigation, and dialogs.
- Include `public/licenses/Galmuri-OFL-1.1.txt`, which contains the upstream copyright notice and the complete SIL Open Font License 1.1 text.
- Use 16px or larger for main Korean copy and form content, 14px or larger for supporting copy, and at least 13px for compact tab labels. Allow line wrapping and user zoom.
- Use the system sans-serif fallback only when Galmuri cannot render a glyph. Do not use DungGeunMo or Pixel Operator.

## 3. Layout

- Mobile first at 320–480px. Center the same narrow app on wider displays with a 460px maximum width.
- Use a pale sky-blue graph-paper page, a white mini-home frame, and an inset white diary sheet.
- Prefer thin solid borders and dotted separators. Small rounded frame corners are acceptable; avoid heavy shadows and large ornamental panels.
- Keep touch targets at least 44×44 CSS px, preserve top/bottom safe areas, and prevent horizontal overflow.
- Respect reduced-motion preferences and maintain visible keyboard focus.

## 4. Components

| Element | Rule |
|---|---|
| Mini-home header | Original ROUTINE.LOG wordmark and a short Korean diary label |
| Menu tabs | Three compact tabs: 다이어리, 달력, 내 공간. Show the selected page with sky-blue fill and a non-color cue |
| Diary frame | White surface with a fine border, short header, dotted dividers, and generous Korean line height |
| Dialog/window | White, lightly outlined, title strip separated by a dotted line; use for future routine forms and confirmations |
| Pixel icon | Original small grid artwork with crisp edges; do not trace source-service icons |
| Local memo | Clearly label that its contents stay in this browser and are not sent to a server |
| Empty state | Brief Korean explanation without claiming that routine or video features already work |

## 5. Screens

### 5.1 Home / diary

- The app opens directly to Home at `/`.
- Show the local date, a Sunday–Saturday week strip, an empty routine area, and a short diary memo.
- Store memo text in browser local storage by local calendar date. Do not send it through a network request or cache it in the service worker.
- Keep the empty routine state clear while routine CRUD remains a later phase.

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
- Test Galmuri Korean glyph coverage and line wrapping on real mobile browsers.
