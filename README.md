# Vazhi (வழி) — AI Travel Companion

**Plan. Pay Fair. Explore.**

Vazhi is a Chennai-focused travel companion combining itinerary planning, transport fare estimates, local discovery and AI-powered voice assistance.

## Features

- Travel planning and tourist itineraries
- Pay Fair estimates for road and public transport
- Chennai bus, metro and suburban rail reference data
- AI chat, speech transcription and spoken replies
- Tamil and English language support
- Guest access, authentication and offline caching

## Technology

React, Vite, Tailwind CSS, JavaScript, TypeScript, Base44 SDK and backend functions.

## Project structure

- `src/pages/` — application screens
- `src/components/` — reusable application and UI components
- `src/lib/` — client utilities and state
- `base44/functions/` — backend endpoints
- `base44/entities/` — data schemas
- `base44/shared/` — transport data and planning logic

## Repository status

Imported from the Base44 application. This is a source snapshot, not a confirmed live GitHub synchronization. Runtime credentials and production database records are not part of the source import. Build and runtime validation, comprehensive security review and dataset licensing review are pending. Keep this repository private until those reviews are complete.

## Base44 development instructions

The original platform instructions are retained below for reference. Git synchronization and deployment instructions apply only after the corresponding Base44 integration is configured.


Use this repository to run and edit the app locally, then publish changes back through Base44.

Any change pushed to the repo will also be reflected in the Base44 Builder.

## Prerequisites

1. Clone the repository using the project's Git URL.
2. Navigate to the project directory.
3. Install dependencies: `npm install`.
4. Install the Base44 CLI: `npm install -g base44@latest`.
5. Install [Deno](https://docs.deno.com/runtime/getting_started/installation/) — the local Base44 backend runs on it.

Run `base44 --help` (or see the [CLI reference](https://docs.base44.com/developers/references/cli/commands/introduction)) for the full command surface.

## Run Locally

Three commands, from the project root:

```bash
base44 login   # one-time per machine
base44 link    # one-time per clone
base44 dev     # local backend + frontend together
```

Open the frontend URL that `base44 dev` prints (typically `http://localhost:5173`).

Notes:

- **Every fresh clone needs `base44 link`.** It writes `base44/.app.jsonc` (the app-id pointer), which is deliberately gitignored. Your app id is in the Builder URL (`app.base44.com/apps/<id>/...`); `base44 link --help` shows the non-interactive flags.
- **`base44 dev` runs the frontend for you** (via `site.serveCommand` in this repo's `base44/config.jsonc`) — never run `npm run dev` yourself: alone it serves a UI with no backend behind it (`[base44] Proxy not enabled`, every `/api` call fails), and alongside `base44 dev` the second Vite silently takes the next port and you end up looking at the wrong one.
- **The app must be published at least once for the UI to load under `base44 dev`.** The frontend boots by fetching app settings from the hosted app; before the first publish that fails and every page redirects to login. The local API works regardless.
- Entities, functions, and auth run locally — entity data is **in-memory only**, wiped when `base44 dev` restarts. Everything else (Core integrations, OAuth login) is forwarded to your deployed app. Full breakdown: [Local development overview](https://docs.base44.com/developers/backend/overview/local-dev/local-development-overview).

## Frontend Only, Hosted Backend

To work on just the frontend against your app's live hosted backend:

```bash
base44 dev --remote
```

⚠️ In this mode writes go to your app's **production data** — plain `base44 dev` keeps everything local.

## Publish Your Changes

After pushing your changes to git, open the Base44 dashboard and publish the app:

```bash
base44 dashboard open
```

This repo syncs to Base44 through git, so publish from the dashboard rather than `base44 deploy` — a CLI deploy ships your local tree directly, bypassing the sync, and the deployed state silently diverges from the repo.

## Docs & Support

GitHub integration: [https://docs.base44.com/developers/app-code/local-development/github](https://docs.base44.com/developers/app-code/local-development/github)

Local development: [https://docs.base44.com/developers/backend/overview/local-dev/local-development-overview](https://docs.base44.com/developers/backend/overview/local-dev/local-development-overview)

Support: [https://app.base44.com/support](https://app.base44.com/support)