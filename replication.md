# Replication guide

A spec for an AI agent (or person) to rebuild Target Tracker from scratch. Read [README.md](../README.md) first for the overview, data model and sync protocol; this file adds build order, behaviour rules and design decisions. Where it says "see file X", X is the reference implementation.

## 1. Stack and scaffolding
- Next.js (App Router, `src/` dir, `@/*` → `src/*` alias), React 19, TypeScript, Tailwind CSS v4 (`@tailwindcss/postcss`), `mongodb` driver. Nothing else: no state library, no UI kit, no test runner, no ORM.
- `next.config.ts`: `trailingSlash: true`. This Next.js version has breaking changes; read `node_modules/next/dist/docs/` before writing framework code.
- Every screen is a `'use client'` component rendered from a static page. The only server code is `src/app/api/sync/route.ts`.
- Env vars: `MONGODB_URI`, `MONGODB_DB` (default `target_tracker`), `APP_PASSCODE` (≥ 12 chars). All optional; without them the app is on-device only.

## 2. Build order
1. `src/types.ts` – `Status`, `STATUS_LABEL`, `STATUSES`, `DailyTarget`, `WeeklyTarget`, `Summary`, `CATEGORIES` (food, transport, bills, shopping, health, fun, other), `Expense`.
2. `src/lib/dates.ts` – local-time `YYYY-MM-DD` helpers: `toISO`, `parseISO`, `isValidISO`, `today`, `addDays`, `weekStartOf` (Monday), `weekEndOf`, `weekNumber` (ISO), `formatLong/Short/Range`. Never use UTC for calendar days.
3. `src/lib/records.ts` – `Kind` (`daily|weekly|expenses`), `SyncRecord`, `recordKey`, and `cleanItem`/`cleanRecord`: whitelist fields, clamp lengths, normalise timestamps to ISO, reject bad dates, force `weekEndDate = weekStart + 6`. Used for backups, sync requests **and** sync responses (all untrusted).
4. `src/lib/api.ts` – the data layer (section 3).
5. Hooks: `useTargets` (load, add/edit/optimistic status/delete-with-undo), `useExpenses`, `useSyncVersion` (bumps when sync pulls changes so views reload).
6. UI: `globals.css` tokens, root layout, `(app)` layout with `Nav`, then screens (section 5).
7. `lib/sync.ts` + `SyncRunner` + `api/sync/route.ts` + `lib/server/mongo.ts`.
8. `lib/reminders.ts` + `ReminderRunner`; `lib/spend.ts`; backup card; sync card.
9. PWA: `manifest.ts`, `public/sw.js`, `PwaSupport` (register SW in production only, install button), icons.

## 3. Data layer rules ([src/lib/api.ts](../src/lib/api.ts))
- One `localStorage` key `tt-data-v1` holds `{ daily[], weekly[], expenses[], deleted{} }`. Read-modify-write the whole object each time; every public method is `async` (so a network backend could replace it) and throws `Error` with a user-facing message.
- After each write dispatch `window` event `tt-changed`; hooks, `SyncRunner` listen to it. Writes fail loudly if storage is full.
- IDs are `crypto.randomUUID()`. `createdAt`/`updatedAt` are ISO strings.
- **`stamp(prev)`** = `max(now, prev + 1ms)`. Used on every update/delete so an edit always sorts after the previous version even if another device's clock is ahead.
- **Delete** removes the item and writes a tombstone `deleted["kind:id"] = {kind,id,at}`; tombstones sync as `data: null` records so deletes don't resurrect.
- Validation: title 1–200 chars, description ≤ 1000, status ∈ enum, `remindAt` matches `HH:MM` 24h, weekly period must be a Monday, expense amount > 0 and ≤ 1e9 (rounded to 2 decimals), expense note ≤ 200, category in enum.
- Targets are updated/moved by changing `date` / `weekStartDate` (`weekEndDate` follows).
- `api.history.daily(from?, to?)` / `.weekly()` return `Summary[]` per period, newest first; `percent` = completed/total rounded to 1 decimal.
- **Backup**: `{app:'target-tracker', version:1, exportedAt, daily, weekly, expenses}`. Import validates with `cleanItem`, merges by id (backup wins), re-stamps items as new edits and clears matching tombstones, so sync keeps restored items.
- **Sync apply**: for each remote record newer than the local copy (string compare of ISO `updatedAt`), replace/remove the item and update tombstones; write with `notify:false` and let `sync.ts` fire its own event.
- Call `navigator.storage.persist()` once to avoid eviction.

## 4. Sync behaviour ([src/lib/sync.ts](../src/lib/sync.ts), [SyncRunner](../src/components/SyncRunner.tsx))
- Passcode stored in `localStorage['tt-passcode']`; sent as `Authorization: Bearer ${encodeURIComponent(code)}`. Server compares SHA-256 digests with `timingSafeEqual` against `encodeURIComponent(APP_PASSCODE)`.
- `tt-synced` is a map `recordKey → updatedAt` of what the server returned last time; only records differing from it are uploaded (batches of 500; always at least one request so remote changes arrive).
- Single-flight: calls during a run set an `again` flag and trigger one more pass. Status (`connected/busy/last/error`) is broadcast with event `tt-sync-status`; pulled changes with `tt-pulled`.
- Triggers: on app open, 1 s after any `tt-changed`, on `online`, when the tab becomes visible, and every 60 s while visible.
- Server upsert is one `bulkWrite` of `updateOne` with an aggregation-pipeline update: `$replaceWith` the new doc only if `$gt: [incoming.updatedAt, existing.updatedAt ?? '']`, else keep `$$ROOT`; `upsert: true`, `ordered: false`. `_id` = `kind:id`. Response is the entire collection (no `_id`). Mongo client is cached on `globalThis` (dev hot reload) and reset on connect failure.
- Errors: 503 when passcode unset/short or DB down, 401 wrong passcode, 413 > 4 MB, 400 malformed or any record fails `cleanRecord`. Never leak internals; log server-side.

## 5. Screens and UX behaviour
Layout: sidebar (`md:` and up, w-60, includes Settings and install button) vs. bottom tab bar on mobile; content is `max-w-3xl`, padded for `env(safe-area-inset-bottom)`. Routes: `/` Dashboard, `/daily`, `/weekly`, `/expenses`, `/history`, `/settings`.

- **Daily / Weekly** share `TargetsPage`. The period comes from `?date=` (daily) or `?week=` (weekly) and navigation uses `history.pushState` (instant, no network). Shows heading, `PeriodNav` (prev / next / "Today" or "This week" / native date picker), a `WeekStrip` of per-day completion for daily, `ProgressCard`, filter pills (All / To do / Done), a quick-add input ("Add a target…") and an add/edit form (`TargetForm`: title, note, 3-way status radio, daily-only reminder time, and a period picker to place the target on another day/week).
  - Item actions: tap checkbox to complete, start (→ in progress), edit, "Move to tomorrow / next week", delete with a 5 s **Undo** toast (delete is hidden optimistically, committed after the timer).
  - **Copy over**: offered when the previous period has unfinished targets; copies those not already present (title match, case-insensitive). Nothing ever carries over automatically.
  - Horizontal swipe changes day/week. Overdue chip for today's targets whose `remindAt` has passed (re-render each minute).
- **Dashboard**: a card each for today and this week (percent, bar, open targets with quick check-off, link in), expenses-this-month summary vs budget, and nudges (no backup yet / sync status / reminders off).
- **History**: Daily/Weekly tabs; stats (daily: day streak where a day still in progress doesn't break it, last-7-days %, completed; weekly: weeks fully done, last-4-weeks %, completed); list of periods with progress bars linking to that period.
- **Expenses**: month navigator, inline add form (amount, category chips, note, date; the last category is remembered in `tt-last-category`), totals, budget bar, per-category breakdown that doubles as a filter, entries grouped by day with day totals, edit/delete, CSV export (`date,category,note,amount`).
- **Settings**: Reminders (4 slots with on/off + time, notification permission, calendar export), Spending (currency from a fixed list of 15, monthly budget), Appearance (System/Light/Dark stored in `tt-theme`), Backup & restore card, Sync card (passcode connect/disconnect, last sync, error).
- `Toast` provider offers `toast(msg, {ms, action})`; all errors surface as toasts or inline `text-danger`.

## 6. Reminders ([src/lib/reminders.ts](../src/lib/reminders.ts))
- Slots: morning 08:00, evening 20:00, weekly (Sunday) 18:00, expenses 21:00, all off by default. Per-target reminders use the target's `remindAt`.
- `dueReminders(now)` is a pure function over a snapshot: an item is due once `now ≥ time` and no more than 180 min late. Evening fires only if open targets remain; expenses only if none logged today; weekly only on Sunday. Each has a stable id (`morning:<day>`, `t:<id>:<time>`, …).
- `ReminderRunner` ticks every 20 s and on focus/visibility, skips ids in `tt-fired-v1` (reset daily), shows a system notification via the service worker/Notification API, falls back to a toast if visible, and un-marks the id if nobody could see it.
- Calendar export builds an `.ics` (CRLF, escaped text, 10-minute events with a `VALARM` at start; daily/weekly slots repeat via `RRULE`, plus upcoming timed targets).

## 7. Design system ([globals.css](../src/app/globals.css))
- CSS variables `--page --surface --line --fg --muted --accent --accent-fg --accent-soft --warn --warn-soft --danger`, exposed to Tailwind via `@theme inline` as `bg-page`, `bg-surface`, `border-line`, `text-fg`, `text-muted`, `text-accent`, etc.
- Light: page `#f6f7f9`, surface `#fff`, accent emerald `#047857`. Dark: page `#0b0f14`, surface `#141a21`, accent `#34d399`. Dark applies via `prefers-color-scheme` unless `data-theme="light|dark"` is set on `<html>`; an inline script in `<head>` applies the saved `tt-theme` before first paint.
- Look: rounded-2xl bordered cards (`border-line bg-surface p-4`), `text-base` inputs (avoid iOS zoom), 2 px accent focus outline, `touch-action: manipulation`, reduced-motion respected, no horizontal overflow (`overflow-x: clip`). Status colours: not started = neutral `line`, in progress = `warn`, completed = `accent`.
- Mobile first: `min-h-dvh`, `viewportFit: 'cover'`, `themeColor` per colour scheme, `appleWebApp` capable.

## 8. PWA ([public/sw.js](../public/sw.js))
- Pre-cache all page URLs (`/ /daily/ /weekly/ /history/ /settings/ /expenses/`) and the `/_next/static/...` URLs found in their HTML, plus manifest and icons. `skipWaiting` on install, `clients.claim` on activate, delete caches whose name ≠ `shell-<VERSION>`.
- Fetch: GET same-origin only; navigations stale-while-revalidate (`ignoreSearch`, so `?date=` pages reuse the cached shell, falling back to `/`); `/_next/static/` and `/icons/` cache-first; everything else stale-while-revalidate. `/api/*` POSTs are never intercepted.
- `notificationclick` focuses an open window and navigates to the notification's `data.url`, or opens one.
- **Bump `VERSION` whenever a release changes cached assets.** Manifest: standalone, portrait, start `/`, icons 192/512 + maskable 512, shortcuts "Today" and "This week". Icons live in `public/icons` (`apple-touch-icon.png` too).

## 9. localStorage keys (all prefixed `tt-`)
`data-v1`, `passcode`, `synced`, `last-sync`, `reminders-v1`, `fired-v1`, `spend-v1`, `theme`, `last-backup`, `last-category`. Only `data-v1` is synced; the rest are per device.

## 10. Verification checklist
- Create/edit/move/delete (with undo) a daily and a weekly target; progress and week strip update immediately.
- Reload offline (DevTools → Offline) on every route after one online visit.
- Two browsers with the same passcode: edit the same item on both, newer wins; delete on one disappears on the other; restore a backup after deletion and confirm it survives sync.
- Wrong passcode → 401 message; unset `APP_PASSCODE` → "Sync is not set up".
- Reminders: set a time one minute ahead and confirm notification/toast, and that it doesn't fire twice.
- Dark/light/system theme with no flash on reload; layouts at ~375 px and ≥ 1024 px with no horizontal scroll.
- `npm run build` passes type-checking.

---

# Module reference

Every source file, what it exports, and how it works. Paths are under `src/` unless noted. Sections 1–10 above explain the rules; this one is the file-by-file map.

## Dependency map
```
types.ts ─┐
dates.ts ─┼─> records.ts ─> api.ts ─┬─> sync.ts ──> SyncRunner / SyncCard / useSyncVersion
          │                         ├─> useTargets / useExpenses ─> *View components
          │                         └─> reminders.ts ─> ReminderRunner / SettingsView
records.ts + server/mongo.ts ─> app/api/sync/route.ts
```
Events on `window` are the only cross-module bus: `tt-changed` (local write, from `api.ts`), `tt-pulled` (sync brought in data, from `sync.ts`), `tt-sync-status` (sync busy/error/last changed, from `sync.ts`).

## App shell (`app/`)
| File | What it does |
| --- | --- |
| `app/layout.tsx` | Root layout. Exports `metadata` (title, Apple web-app capable, icons) and `viewport` (`viewportFit: cover`, per-scheme `themeColor`). Inline `<head>` script copies `localStorage['tt-theme']` to `<html data-theme>` before paint. Body wraps `children` in `ToastProvider` and mounts three invisible runners: `ServiceWorker`, `ReminderRunner`, `SyncRunner`. Imports `globals.css`. |
| `app/(app)/layout.tsx` | Chrome for all screens: desktop sidebar (`Nav variant="sidebar"` + `InstallButton`), `<main>` (max-w-3xl, bottom padding for the tab bar), mobile bottom tabs (`Nav variant="tabs"`). |
| `app/(app)/page.tsx`, `daily/`, `weekly/`, `expenses/`, `history/`, `settings/` | One-line pages rendering `DashboardView`, `DailyView`, `WeeklyView`, `ExpensesView`, `HistoryView`, `SettingsView`. Daily and weekly are wrapped in `<Suspense>` because they call `useSearchParams`. |
| `app/api/sync/route.ts` | The only server endpoint, `POST` (see section 4). Helpers: `authorized` (SHA-256 + `timingSafeEqual`), `upsert` (atomic keep-newer pipeline), `fail`. |
| `app/manifest.ts` | Static web manifest (`force-static`). |
| `app/globals.css` | Tailwind import, colour tokens, theme overrides, base resets (section 7). |

## Core library (`lib/`)
| File | Exports | How it works |
| --- | --- | --- |
| `types.ts` | `Status`, `STATUS_LABEL`, `STATUSES`, `Target`, `DailyTarget`, `WeeklyTarget`, `Summary`, `CATEGORIES`, `Category`, `CATEGORY_LABEL`, `Expense` | Pure types/constants. `STATUSES` is derived from `STATUS_LABEL` keys so the enum and labels cannot drift. |
| `lib/dates.ts` | `toISO`, `parseISO`, `isValidISO`, `today`, `addDays`, `weekStartOf`, `weekEndOf`, `currentWeekStart`, `weekNumber`, `formatLong/Short/Range` | Local-time calendar-day strings. `parseISO` builds a local `Date` (never `new Date('YYYY-MM-DD')`, which is UTC). `isValidISO` round-trips to reject `2026-02-31`. `weekStartOf` returns the Monday. `weekNumber` is ISO-8601 (Thursday decides the year). `formatRange` collapses shared month/year ("Dec 7 – 13, 2026"). |
| `lib/records.ts` | `KINDS`, `Kind`, `Item`, `SyncRecord`, `recordKey`, `round2`, `isMonday`, `cleanItem`, `cleanRecord` | The trust boundary shared by browser and server. `cleanItem` rebuilds an object from whitelisted fields only (ids ≤ 100 chars, title ≤ 200, note ≤ 1000/200, bad category → `other`, missing `updatedAt` → `createdAt`, weekly end recomputed). `cleanRecord` additionally requires `data._id === id` and stamps `data.updatedAt` with the record's `updatedAt`; `data: null` is a delete. Returns `null` for anything unusable. |
| `lib/api.ts` | `api` (`daily`, `weekly`, `expenses`, `history`), `CHANGED_EVENT`, `snapshot`, `exportData`, `importData`, `lastBackup`, `hasData`, `localRecords`, `applyRemote`, `requestPersistence`, types `TargetInput`, `UpdateInput`, `ExpenseInput`, `BackupInfo` | See section 3. `collection(c)` is one generic factory producing `list/create/update/remove` for both daily and weekly, parameterised by `field(c)` (`date` or `weekStartDate`). `summarize` groups by period, counts completed/in-progress, sorts keys descending. `readDB` is defensive (corrupt JSON → empty DB). |
| `lib/sync.ts` | `syncNow`, `syncStatus`, `connect`, `disconnect`, `SYNCED_EVENT`, `STATUS_EVENT`, type `SyncStatus` | Client half of sync (section 4). `connect` stores the passcode, clears `tt-synced` (forces full re-upload) and syncs. `disconnect` removes passcode/synced/last-sync but keeps all data. After a response, if the passcode was changed/removed mid-flight the result is discarded. |
| `lib/server/mongo.ts` | `records()`, type `RecordDoc` | Lazily connects (8 s server-selection timeout), caches the promise on `globalThis`, deletes the cache on failure so the next request retries. Collection `records` in `MONGODB_DB`. Server-only; never import from client code. |
| `lib/reminders.ts` | `loadSettings`, `saveSettings`, `anyEnabled`, `dueReminders`, `wasFired`, `markFired`, `unmarkFired`, `permission`, `askPermission`, `notify`, `buildCalendar`, `DEFAULT_SETTINGS` | Section 6. `notify` prefers `registration.showNotification` (works on Android when the page is backgrounded) and falls back to `new Notification`; returns `false` if permission isn't granted so the caller can show a toast. `askPermission` is called inside a user gesture (form submit, toggle, button). |
| `lib/spend.ts` | `CURRENCIES`, `DEFAULT_SPEND`, `loadSpend`, `saveSpend`, `money`, `monthKey`, `monthBounds`, `addMonths`, `formatMonth`, `formatDay`, `sumOf`, `byCategory`, `byDay`, `csvOf` | Settings in `tt-spend-v1`. `money` uses `Intl.NumberFormat` with a plain fallback for unknown currency codes. Month maths goes through local `Date`s. Sums are rounded to 2 decimals to avoid float drift. `byDay` relies on input already being newest-first. `csvOf` quotes notes and doubles embedded quotes. |
| `lib/useTargets.ts` | `useTargets(adapter, key)`, types `Adapter`, `TargetsApi` | Loads one period via `adapter.list(key)`, reloading when `key` or the sync version changes; a `stale` flag drops out-of-order responses. Returns `{items, loading, error, setError, reload, add, edit, setStatus, softDelete}`. `add(v, period?)` only appends locally if the target landed in this period; `edit` with a different `period` removes it from the list; `setStatus` is optimistic with rollback; `softDelete(id)` hides the item, schedules the real delete in 5 s, and returns an `undo` function. A `pending` map hides soft-deleted ids from reloads, and unmount/period change flushes pending deletes immediately. |
| `lib/useExpenses.ts` | `useExpenses(from, to)` | Same pattern as `useTargets` for a date range, keeping the list sorted newest-first. |
| `lib/useSyncVersion.ts` | `useSyncVersion()` | Counter incremented on each `tt-pulled`; include it in effect deps to reload after a sync. |

## Components (`components/`)
**Screens (client components, one per route)**
| File | Behaviour |
| --- | --- |
| `DashboardView` | Greeting by hour (<12 morning, <18 afternoon, else evening). Local `Card` component renders a period's percent, `ProgressBar`, up to 4 open targets with a complete-checkbox and "+ N more", empty/loading/error states, and a link in. Two cards (today from `useTargets(api.daily, today)`, this week) plus a Spending card (month total, optional budget bar, "N left/over", today's spend). Banners: back-up reminder (not connected to sync, has data, last backup > 14 days or never; links `/settings#backup`) and a dismissible "Get reminders" nudge (no reminder enabled and `tt-nudge-reminders` unset). Mobile shows a Settings icon in the header (Settings isn't a tab). |
| `DailyView` | Reads `?date=` (validated; default today). `go(d)` uses `history.pushState` (omits the param for today). Fetches per-day totals for the visible week via `api.history.daily(weekStart, weekEnd)` (re-run when the list length or sync version changes) and overlays live numbers for the open day. Passes heading, `PeriodNav`, `WeekStrip` into `TargetsPage`. |
| `WeeklyView` | Reads `?week=`; any date is snapped to its Monday. Heading shows ISO week number and range. Steps by 7 days. No strip. |
| `TargetsPage` | The shared list screen (generic over target type). State: open form, filter (`all|todo|done`), quick-add text. Features: error banner with Retry; `ProgressCard`; **Copy over** banner computed from the previous period's unfinished targets minus title matches; quick-add input (Enter adds; sliders button opens the full form prefilled with the typed title); filter pills with counts; loading skeleton / empty state / filtered-empty message; list of `TargetItem`; `TargetForm` modal. Actions: `save` (create in chosen period or edit, toast if it moved), `move` to next day/week, `remove` (soft delete + Undo toast), toggle (vibrates 12 ms when completing). Swipe: horizontal travel > 90 px with vertical < 50 px steps the period (ignored while the form is open). Re-renders every minute so overdue chips update; a reminder is overdue when `isToday`, not completed and `remindAt < now HH:MM`. |
| `HistoryView` | Tabs Daily/Weekly; loads `api.history[tab]()` (reload on sync); `stats()` computes the three summary tiles (section 5); list items link to `/daily?date=…` or `/weekly?week=…`. |
| `ExpensesView` | Month state (`YYYY-MM`) with `PeriodNav`; `useExpenses(from,to)`. Summary card (total, budget bar that turns `bg-danger` when over, average per day = total ÷ days elapsed, 0 for future months). Inline add form (amount, date, `CategoryChips`, note); the chosen category persists in `tt-last-category`; adding to another month shows a toast. Category list is sorted by total, shows % of month and bars scaled to the top category, and clicking toggles a filter. Day groups with totals; each row opens `ExpenseForm`. "Export all as CSV" downloads every expense (not just the month). |
| `SettingsView` | Reminder slots (`Switch` + time input; enabling the first one requests notification permission), permission state messages (unsupported / denied with Chrome instructions / default with an Allow button), "Send a test" and "Add to Google Calendar" (`.ics` download), currency select and budget field (digits only, ≤ 2 decimals, saved on every change), theme segmented control (`applyTheme` sets/removes `data-theme` and `tt-theme`), then `SyncCard` and `BackupCard`. Section ids `rem`, `spending`, `backup`, `sync` are deep-link targets. |

**Building blocks**
| File | Behaviour |
| --- | --- |
| `Nav` | `NAV` array of 6 entries; Settings is `sidebarOnly`. Active = exact match for `/`, prefix match otherwise. Sidebar variant: labelled rows. Tabs variant: fixed bottom bar, 5 columns, 56 px min height, hidden at `md:`. |
| `PeriodNav` | Prev / Next / "current" (disabled when already current) buttons plus a calendar button that calls `showPicker()` on a visually hidden `<input type="date">`. Reused for days, weeks and months. |
| `WeekStrip` | 7 tab buttons (weekday, day number, mini progress bar, `done/total` or –); today's weekday label is accent-coloured; selected day has accent border. |
| `TargetItem` | One row: `TargetCheck`, title/note (click to edit; completed = muted strikethrough), chips (In progress, Start, reminder time with "· overdue"), and an overflow menu (Edit, move label, Delete). The menu closes on outside pointer/Escape and opens upward when < 220 px remain below the button. |
| `TargetCheck` | 24 px circle button: empty, in-progress (warn ring + dot), or filled accent with a check; `aria-pressed`. |
| `TargetForm` | Bottom-sheet on mobile / centred dialog on `sm:`. Fields: title (≤ 200), note (≤ 1000), `StatusControl`, date (for weeks: "pick any date", shows "Week N · range", warns "will move out of this day/week" if the period differs), reminder time (daily only, with Clear). Escape or backdrop click closes; focus goes to title; submit calls `askPermission()` when a reminder is set; errors shown inline. |
| `StatusControl` | Three-option radiogroup with per-status active colours. |
| `Progress` | `summarize(items)` (total, completed, inProgress, notStarted, remaining, percent to 1 decimal), `ProgressBar` (accessible `progressbar`), `ProgressCard` (percent plus counts). |
| `ExpenseForm` | Edit-only modal for an expense (amount, `CategoryChips`, note, date, Delete). Exports `parseAmount` (accepts `12`, `12.5`, `12,50`; else `NaN`) and `CategoryChips`. |
| `Toast` | `ToastProvider` + `useToast()` → `toast(message, {ms?, action?})`. One toast at a time (a new one replaces the previous), default 5 s, `aria-live=polite`, positioned above the tab bar on mobile. Messages may contain `\n`. |
| `BackupCard` | "Save backup" (downloads `target-tracker-backup-<date>.json`, updates last-backup time) and "Restore from file" (hidden file input → `importData`; error shown inline). |
| `SyncCard` | Reads `syncStatus()` and re-reads on `tt-sync-status`. Disconnected: password field + Connect. Connected: last-synced time or "Syncing…", "Sync now", "Disconnect"; shows `error` if any. |
| `SyncRunner` | Invisible; sync triggers listed in section 4. |
| `ReminderRunner` | Invisible; polling and fired-tracking described in section 6. Multiple reminders that miss notification are merged into one 8 s toast. |
| `PwaSupport` | `ServiceWorker` (calls `requestPersistence()`, registers `/sw.js` after `load`, production only) and `InstallButton` (captures `beforeinstallprompt`, hides after `appinstalled` or choice). |
| `Icons` | Inline 24×24 stroke SVGs (`IconHome`, `IconDay`, `IconWeek`, `IconHistory`, `IconCheck`, `IconMore`, `IconLeft`, `IconRight`, `IconPlus`, `IconBell`, `IconSliders`, `IconWallet`, `IconDownload`) built on one `Icon` wrapper (`currentColor`, round caps, `aria-hidden`). No icon library. |

## Static assets
`public/sw.js` (section 8) and `public/icons/{icon-192,icon-512,maskable-512,apple-touch-icon}.png`. The app mark is not defined anywhere else; any square icon works, the maskable one needs ~10 % safe-zone padding.
