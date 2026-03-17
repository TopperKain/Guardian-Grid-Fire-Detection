# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + TailwindCSS + Leaflet + Recharts

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── wildfire-watch/     # Guardian Grid - wildfire detection dashboard (React + Vite)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts, run via `pnpm --filter @workspace/scripts run <script>`
├── pnpm-workspace.yaml     # pnpm workspace (artifacts/*, lib/*, lib/integrations/*, scripts)
├── tsconfig.base.json      # Shared TS options (composite, bundler resolution, es2022)
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## Guardian Grid Application

A wildfire detection and first responder alert system focused on a **30-mile radius around Doral Academy of Northern Nevada** (39.4605, -119.8483) in Reno, Nevada:
- Monitors 11 camera positions across Reno-area zip codes using haversine distance filtering
- Runs **24/7 automated analysis** every 5 minutes on all cameras within range
- Displays all 11 cameras with live feed imagery; cameras with active fire detections show smoke/fire images with red FIRE badges
- Fire cameras show AI-generated wildfire smoke detection images (stored in `public/images/wildfire-smoke-*.png`)
- No demo fires — only real detections are shown
- Reports findings to first responders within the 30-mile zone
- Provides a real-time dashboard with interactive map (Leaflet) centered on Doral Academy, stats, and recent alerts
- Manages first responder units and sends prioritized notifications
- Tracks alert lifecycle (active -> acknowledged -> resolved / false_alarm)

### Live Camera Integration
- **Nevada 511**: Set `NEVADA_511_API_KEY` env var to connect to Nevada DOT cameras (free key from nvroads.com/developers). Cameras are auto-filtered to 30mi radius.
- **NDOT monitoring points**: 11 predefined camera positions covering major Reno highways (I-80, US-395, I-580, SR-431, SR-659, US-40) plus UNR campus
- **Auto-scan service**: Backend automatically analyzes all cameras every 5 minutes. Runs on server startup. Only fire detections are returned to frontend.

### Auto-Scan Service (`auto-scan.ts`)
- Starts automatically when server boots
- Scans all live cameras every 5 minutes
- Creates alerts and detections in the database for any positive findings
- Attaches fire video clip URLs to detected fires
- Exposes status via `GET /api/cameras/auto-scan` (returns only fire detections, not clear results)
- Manual trigger via `POST /api/cameras/auto-scan/trigger`

### Coverage Zone
- Center: Doral Academy of Northern Nevada (39.4605, -119.8483)
- Radius: 30 miles (haversine distance)
- All cameras, fires, and responders must be within this range

### Database Tables
- `alerts` - Wildfire alerts with coordinates, severity, status, confidence scores
- `detections` - Analysis results from traffic camera image processing
- `responders` - First responder units (fire dept, emergency services, forest service, police) — all within 30mi of Doral Academy
- `notifications` - Notifications sent to responders with priority levels

### API Endpoints
- `GET/POST /api/alerts` - List/create wildfire alerts
- `GET/PATCH /api/alerts/:id` - Get/update individual alerts
- `POST /api/detections/analyze` - Analyze image for wildfire indicators
- `GET /api/detections` - List detection history
- `GET/POST /api/responders` - List/add first responder units
- `POST /api/responders/:id/notify` - Send alert notification to responder
- `GET /api/notifications` - List all notifications
- `GET /api/dashboard/stats` - Dashboard statistics
- `GET /api/cameras` - List monitoring cameras within 30mi range
- `POST /api/cameras/:id/analyze` - Analyze a camera feed for wildfire indicators
- `GET /api/cameras/status` - Get camera system connection status
- `GET /api/cameras/auto-scan` - Get auto-scan status and fire detections
- `POST /api/cameras/auto-scan/trigger` - Trigger manual scan
- `GET /api/cameras/zip-codes` - List monitored Reno zip codes with coordinates

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly. Running `tsc` inside a single package will fail if its dependencies haven't been built yet.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite...etc, not `tsc`.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array. `tsc --build` uses this to determine build order and skip up-to-date packages.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request and response validation and `@workspace/db` for persistence.

- Entry: `src/index.ts` — reads `PORT`, starts Express, starts Guardian Grid auto-scan
- App setup: `src/app.ts` — mounts CORS, JSON/urlencoded parsing, routes at `/api`
- Routes: `src/routes/index.ts` mounts sub-routers
- Auto-scan: `src/lib/auto-scan.ts` — 24/7 camera analysis service with fire video clips
- Camera sources: `src/lib/camera-sources.ts` — Reno NDOT cameras, Nevada 511 integration, 30mi haversine radius filtering
- Depends on: `@workspace/db`, `@workspace/api-zod`, `jpeg-js`

### `artifacts/wildfire-watch` (`@workspace/wildfire-watch`)

React + Vite frontend for the Guardian Grid application. Uses Leaflet for mapping, Recharts for data visualization, and React Query for API calls. Map centered on Doral Academy of Northern Nevada.

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL. Exports a Drizzle client instance and schema models.

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec (`openapi.yaml`) and the Orval config (`orval.config.ts`).

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client from the OpenAPI spec.

### `scripts` (`@workspace/scripts`)

Utility scripts package. `pnpm --filter @workspace/scripts run seed` to seed the database.
