# DESIGN — Routine Log / Retro OS

## 1. Finalized direction
An original mobile UI based on a black-and-white minimal retro OS and bitmap graphics inspired by the classic Macintosh era. It should feel like a calm record-keeping tool while remaining modern and intuitive to operate. Do not reproduce the actual screen, logo, icons, or window shape of a specific existing OS. Exclude characters, gamification, rounded cards, glossy effects, gradients, excessive patterns, and meaningless English decoration.

### Color tokens
| Token | Value | Use |
|---|---|---|
| `--paper` | `#FFFFFF` | Background, windows, standard buttons |
| `--ink` | `#000000` | Text, icons, lines, emphasized buttons, shadows |
| `--accent` | `#BCE3FA` | Selected date, active tab, save button, secondary focus |

Use only these three fixed UI colors; do not add gray. Distinguish disabled states with dotted/dashed lines, hatch marks, copy, or icons while maintaining sufficient contrast. Actual videos/user photos retain their original colors. Use black text on sky blue. Never rely on color alone to communicate status.

## 2. Typography
- DungGeunMo (둥근모꼴): Korean UI, headings, buttons, routine names. Pixel Operator: English wordmark, date numerals, times, and REC/PLAY timecodes.
- Confirm that font files and licenses allow distribution before self-hosting WOFF2/WOFF files. If not available, use legible system Korean/monospace fallbacks. A sans-serif fallback is allowed if user input/long text is difficult to read.
- Heading 22–26px, section 18px, body/form 16px, supporting text 13–14px, time 16–20px. Do not clip information when zooming or wrapping. Avoid excessive anti-aliasing/transforms for pixel fonts and test at appropriate integer sizes.
- Korean is the default UI language; allow English only for the logo and meaningful video terms.

## 3. Layout and grid
- Target mobile widths 320–480px, default content width 390px. On larger screens, center the same layout with `max-width: 480px`.
- Use a 4px spacing scale; 16px screen margins, 24px between sections, 8–12px between items, and a 52px minimum row height.
- `border-radius: 0`. Use a 2px black outer border and 1px black internal dividers. Major dialogs/buttons use a hard black shadow of 3–4px (`blur: 0`).
- Fixed bottom tabs: about 64px high plus `env(safe-area-inset-bottom)`. Apply top/side safe areas. Reserve enough content padding so scrolling content is not hidden behind tabs. Account for keyboard/mobile address-bar changes.
- All primary touch targets are at least 44×44 CSS px. Long routine titles wrap; status and ⋮ have separate touch areas.
- Keep scrolling/focus predictable. Use short motion only where needed and respect `prefers-reduced-motion`.

## 4. Components
| Element | Rule |
|---|---|
| App header | Original pixel camera/ROUTINE.LOG wordmark, screen title, black divider |
| Button | Square corners, 2px black border. Default white/black text; emphasized black/white or sky-blue/black. Reduce shadow when pressed |
| OS window/modal | White square window, 2px outline + 4px black shadow. Keep original dotted/pixel title-bar decoration minimal. Title and close button, body, bottom cancel/confirm. Long content scrolls on narrow screens |
| Input | White, 1–2px border, label above, black cursor, error message and `!` icon |
| Date cell | Today: outline + today marker; selected: `#BCE3FA` fill + black outline. May show both today and selected at once |
| Success status | Black background + white pixel check + `성공` |
| Failure status | White + black border + pixel X + `실패` |
| Incomplete status | White + dotted or black border + pixel clock/ellipsis + `미완료` |
| ⋮ menu | Three square pixel dots. Label edit/delete actions separately |
| Tabs | HOME/calendar/profile dot icons and Korean labels, three equal-width cells. Selected cell is sky blue |
| Progress | Pixel-block progress bar and progress copy. Use indeterminate instead of a fake percentage when unclear |
| Icons | Original 16×16 or 24×24 pixel grid (integer scale, crisp edges). Home/calendar/person/camera/play/check/X/clock/trash/recurrence/move |
| Empty/error | Brief guidance + actionable button. Disable non-clickable controls and explain why |

Modals must be accessible dialogs with linked title/description, focus move/return, and Esc/back behavior. When canceling a recording, explain whether data is retained. Provide screen-reader names, keyboard interaction, selected/disabled attributes, and an error live region.

## 5. Screen wireframes

### 5.1 Entry/authentication
```text
┌─────────────────────────────┐
│                             │
│       [픽셀 카메라 로고]     │
│         ROUTINE.LOG         │
│                             │
│        [ 시작하기 ]         │
└─────────────────────────────┘
```
Login/sign-up use a centered OS window. Include email, password, login, sign-up switch, password visibility toggle, error guidance, and duplicate-submit prevention.

### 5.2 Home
```text
┌─────────────────────────────┐
│ ROUTINE.LOG         [camera]│
├─────────────────────────────┤
│ 2026년 8월 12일    [<] [>] │
│ 일  월  화  수  목  금  토  │
│  9  10  11 [12] 13  14  15 │
│ 8월 12일 루틴          [+]  │
├─────────────────────────────┤
│ 08:00  기상       [✓성공] ⋮ │
│ 09:00  물 한잔    [×실패] ⋮ │
│ 10:00  아침 식사  […미완료]⋮│
│       [+ 루틴 추가]         │
├─────────┬─────────┬─────────┤
│  홈     │ 캘린더  │ 내정보  │
└─────────┴─────────┴─────────┘
```
Wrap long titles. If the list is empty, center `+` and `루틴을 추가해 보세요`. Achievement rate was only a suggestion in an earlier design and is excluded from the core screen (optional later).

### 5.3 Add/edit routine window
```text
┌────── 루틴 추가 ─────[×]─┐
│ 시간                      │
│       [ 08 : 00 ]         │
│ 내용                      │
│ [ 기상                  ] │
│ □ 반복                   │
│ [일][월][화][수][목][금][토]│
│           [취소] [저장]   │
└───────────────────────────┘
```
Use an original 24-hour scroll/input control. Show weekday options when recurrence is checked. Use the same window system for deletion/scope and status selection. For deletion, use a warning pixel icon and clear copy instead of red.

### 5.4 Verification
Status selection window → success (record/select) or failure (reason text). Video preview uses a black-bordered viewfinder, actual clip, and duration. Provide select again / save. Show REC only during actual recording. Keep loading/failure messages inside the window.

### 5.5 Monthly calendar/history
```text
┌─────────────────────────────┐
│ 캘린더                      │
│ [<]    2026년 8월      [>]  │
│ 일  월  화  수  목  금  토  │
│       ... 월간 날짜 ...     │
│  9  10  11 [12] 13 14 15   │
├─────────────────────────────┤
│ 8월 12일 기록               │
│ [▷ 영상보기]                │
│ 오늘의 인증 영상 순서/재생  │
│ 08:00 기상        [✓성공]   │
│ 09:00 물 한잔     [×실패]   │
│       사유: 까먹었다..      │
├─────────┬─────────┬─────────┤
│ 홈      │ 캘린더  │ 내정보  │
└─────────┴─────────┴─────────┘
```
The player uses an original retro media window and native video controls (for accessibility). Provide individual video list and up/down buttons to change order. Disable Watch Video when none exist; show a pixel progress bar while creating and retry on failure.

### 5.6 Profile
```text
┌─────────────────────────────┐
│ 내정보                      │
│ [□ 사진] 사용자명  [수정]   │
│          이메일             │
├─────────────────────────────┤
│ 반복 루틴 관리      [+ 추가]│
│ 06:00 알약    월·화      ⋮  │
│ 07:00 기상    매주 평일  ⋮  │
│ 08:00 커피    매주 주말  ⋮  │
│ 09:00 식사    매일       ⋮  │
│ [로그아웃]                  │
├─────────┬─────────┬─────────┤
│ 홈      │ 캘린더  │ 내정보  │
└─────────┴─────────┴─────────┘
```

## 6. Implementation guide/review
Reuse shared CSS tokens and `Button`, `PixelIcon`, `WindowDialog`, `StatusButton`, `WeekCalendar`, `MonthCalendar`, `BottomNav`, `RoutineRow`, `EmptyState`, and `VideoPreview`. Define square styles from the start instead of overriding a framework's default rounded theme.
Review at 320/375/390/430/480px, with large text, open keyboard, notch, and OS dark mode. Check pixel-font sharpness and touch targets on real mobile devices. Do not add decorative copy that a screen does not need.
