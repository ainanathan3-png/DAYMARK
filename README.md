# Daymark

A local-first target tracker built with Next.js App Router, TypeScript, Tailwind CSS, Framer Motion, and Lucide.

## Getting started

Install dependencies with `npm install`, then run `npm run dev`. Open the address printed by Next.js (normally http://localhost:3000). Run `npm run build` for a production build, `npm run typecheck` for type checking, and `npm test` for the data-model tests (Node.js 22.18 or newer).

## Install and deploy

Daymark is an installable Progressive Web App, not an app-store package or a native executable. Deploy the project to a Next.js-compatible host (for example, Vercel): import the project, use the default Next.js build settings, and publish it. Share the resulting HTTPS URL. The service worker requires HTTPS, except on localhost, and is enabled in production builds (`npm run build` followed by `npm start`).

Open the deployed site and visit Settings for installation instructions. On iPhone and iPad, use Safari's Share menu and choose **Add to Home Screen**. On Android and supported desktop browsers, use the **Install app** button when available, or the browser's install/add-to-home-screen menu. Browser support and menu names vary.

After the first online visit and successful service-worker installation, the app's pages are cached for offline use. The initial download and future app updates require a connection; browser storage eviction or private browsing can remove the cache or local data. Export a backup before changing devices, origins, browsers, or installing on iOS, where the installed app can have separate storage from Safari. Backups are imported from Settings.

## How tracking works

- Progress is completed targets out of listed targets. A day uses its Daily list, a week its Weekly list, and a month both. Weeks run Monday through Sunday; months are calendar months. Unfinished targets are only carried forward when you choose Copy.
- A day counts toward a streak when everything listed on it is done. The streak remains active through an unfinished current day. Moving or deleting an unfinished target changes that day's result.
- Earlier versions had a manual counter with number goals. A past day, week or month with no listed targets still shows those saved numbers.
- Settings, progress, and history are stored in this browser's local storage. They do not sync across devices and can be lost when browser data is cleared. Export a JSON backup from Settings to retain a copy; importing replaces the current data.
- Reminders (morning, daily check-in, Sunday review, spending log and per-target times) are opt-in. They show only while Daymark is open; export the calendar file for alerts when it is closed.
- The Expenses page records amounts by category and date, with an optional monthly budget and CSV export. Expenses and targets are included in JSON backups and removed by Reset all data.
- The standalone `index.html` from the earlier version is separate and its data is not automatically migrated into this app.
