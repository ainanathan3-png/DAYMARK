# Daymark improvement plan

## What was reviewed

- Live reference: [tracker-dwbs.vercel.app](https://tracker-dwbs.vercel.app/)
- Workspace app: Daymark, a Next.js target tracker with a dashboard, statistics, history, settings, local backups, dark mode, and installable/offline PWA support.

The live URL is a **different app/build** from the Daymark source in this workspace. The live app presents daily and weekly target summaries, a spending total, daily/weekly target pages, expenses, history, reminder-related settings, and bottom navigation. Its manifest and service worker describe an offline-capable installable app with shortcuts. These are useful product ideas, but live-site source changes cannot be made through this workspace's Daymark files.

## Finding to address first

The browser reported **React hydration error #418** on the live homepage. This means the initial browser render does not match the server-rendered HTML. The visible page includes a date and a time-based greeting; locale, timezone, or current-time differences are plausible sources, but the precise cause needs to be confirmed in that app's source and production server/client render. Fix and verify the mismatch before using the live page as a stable release reference.

## What Daymark already does well

- Shows daily, weekly, and monthly progress together.
- Includes streaks, recent activity, statistics, history filters, and goal-balance suggestions.
- Supports theme selection, local data export/import, install instructions, and offline navigation after the first visit.
- Preserves previous period targets in history instead of silently rewriting them.

## Recommended improvements

### 1. Make first-time goal setup more obvious — high priority

Daymark already exposes daily, weekly, and monthly targets in Settings, and uses reasonable starting defaults. The gap is discoverability: the dashboard can show progress controls before users understand or personalize their goals.

**Recommendation**

- Add a concise first-run dashboard prompt with a direct link to target settings.
- Explain how daily entries contribute to the weekly and monthly totals.
- Keep target setup optional and let users change goals later without losing recorded progress.

**Acceptance checks**

- A new user can find and edit all three targets from the dashboard in one action.
- Existing progress and historical period snapshots remain unchanged when unrelated settings are edited.

### 2. Turn the notification placeholder into an honest reminder option — high priority

The current notification control is explicitly a placeholder. A reminder can be useful, but a browser-only app cannot promise a reliable notification while closed without a push service and server-side scheduling.

**Recommendation**

- If implementing without a backend, offer a daily reminder time that can fire only while Daymark is open and the browser has granted notification permission.
- Ask for permission only after the user enables reminders, explain why it is needed, and handle denied/unsupported permissions.
- Clearly say that background/closed-app reminders are not supported in this mode.
- Treat reliable reminders while the app is closed as a separate future feature requiring push infrastructure.

**Acceptance checks**

- No permission prompt appears until the user opts in.
- The time is saved and can be changed or disabled.
- Unsupported or denied permission produces a clear, non-blocking explanation.
- The UI does not claim that a closed app will send reminders.

### 3. Add optional, local-only expense tracking — medium priority

The live tracker includes a spending summary and an expenses page; this can complement Daymark without changing its goal-tracking focus.

**Recommendation**

- Start with a small dashboard widget: this month's total and a short list of recent expenses.
- Add and remove an expense using amount, date, and an optional note.
- Let users choose a currency and include expense records in backup export/import.
- Keep expenses optional and local to the device; do not imply bank syncing or financial advice.

**Acceptance checks**

- Expenses are validated, persisted, and grouped by calendar month.
- Adding/removing an expense updates the widget immediately.
- Export then import restores expense entries and currency.
- Empty state explains how to add the first expense.

### 4. Preserve the best parts of both products

Keep Daymark's analytics, history, goal suggestions, dark mode, and backup controls. Borrow the reference app's simpler daily/weekly entry points and concise monthly spending summary rather than replacing Daymark's existing dashboard with a new navigation model.

## Scope and deployment note

This document records the comparison and suggested roadmap; it does not change application behavior. The live reference URL is not the build currently represented by this workspace, so fixing its hydration error requires locating that deployment's source repository. Deploying workspace changes to the reference URL also requires confirming or changing the Vercel project's connected repository and production branch.
