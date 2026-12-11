# Daymark

A local-first target tracker built with Next.js App Router, TypeScript, Tailwind CSS, Framer Motion, and Lucide.

## Getting started

Install dependencies with `npm install`, then run `npm run dev`. Open the address printed by Next.js (normally http://localhost:3000). Run `npm run build` for a production build, `npm run typecheck` for type checking, and `npm test` for the data-model tests (Node.js 22.18 or newer).

## Install and deploy

Daymark is an installable Progressive Web App, not an app-store package or a native executable. Deploy the project to a Next.js-compatible host (for example, Vercel): import the project, use the default Next.js build settings, and publish it. Share the resulting HTTPS URL. The service worker requires HTTPS, except on localhost, and is enabled in production builds (`npm run build` followed by `npm start`).

Open the deployed site and visit Settings for installation instructions. On iPhone and iPad, use Safari's Share menu and choose **Add to Home Screen**. On Android and supported desktop browsers, use the **Install app** button when available, or the browser's install/add-to-home-screen menu. Browser support and menu names vary.

After the first online visit and successful service-worker installation, the app's four pages are cached for offline use. The initial download and future app updates require a connection; browser storage eviction or private browsing can remove the cache or local data. Export a backup before changing devices, origins, browsers, or installing on iOS, where the installed app can have separate storage from Safari. Backups are imported from Settings.

## How tracking works

- Add or remove whole units of progress for today from the dashboard. Weekly and monthly progress are sums of daily entries. Weeks run Monday through Sunday; months are calendar months.
- A day counts toward a streak when its daily target is reached. The streak remains active through an unfinished current day if yesterday's goal was reached. Days tracked and averages include entries explicitly reset to zero; averages cover tracked periods, including the current period.
- Changing targets updates today's entry and the current week/month's target snapshots, when those periods have entries. Previous periods retain their recorded targets. History and statistics are derived from entries and those snapshots.
- Settings, progress, and history are stored in this browser's local storage. They do not sync across devices and can be lost when browser data is cleared. Export a JSON backup from Settings to retain a copy; importing replaces the current data.
- Daily reminders are opt-in and ask for notification permission only when enabled. They run only while Daymark is open and active; they do not run after the app is closed. Reminder time and enabled state are stored in local settings.
- The optional dashboard expense widget tracks dated amounts and notes on this device. Choose a display currency in Settings; monthly totals follow calendar months. Expenses are included in JSON backups and removed by Reset all data.
- The standalone `index.html` from the earlier version is separate and its data is not automatically migrated into this app.
