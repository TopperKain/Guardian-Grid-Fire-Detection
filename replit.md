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
│   └── wildfire-watch/     # WildfireWatch - wildfire detection dashboard (React + Vite)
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

## WildfireWatch Application

A wildfire detection and first responder alert system that:
- Filters through satellite and traffic camera footage to identify potential wildfires
- Reports findings to first responders in the area
- Provides a real-time dashboard with interactive map (Leaflet), stats, and recent alerts
- Supports wildfire detection analysis with confidence scoring and severity classification
- Manages first responder units and sends prioritized notifications
- Tracks alert lifecycle (active -> acknowledged -> resolved / false_alarm)
- Integrates with live traffic camera systems (Nevada 511 API) with demo mode fallback

### Live Camera Integration
- **Nevada 511**: Set `NEVADA_511_API_KEY` env var to connect to Nevada DOT cameras (free key from nvroads.com/developers)
- **Demo mode**: 12 simulated cameras across Nevada and California available without API key
- Cameras can be individually analyzed for wildfire indicators
- Analysis results auto-create alerts when fire is detected

### Database Tables
- `alerts` - Wildfire alerts with coordinates, severity, status, confidence scores
- `detections` - Analysis results from satellite/traffic camera image processing
- `responders` - First responder units (fire dept, emergency services, forest service, police)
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
- `GET /api/cameras` - List available live cameras (supports Nevada 511 + demo)
- `POST /api/cameras/:id/analyze` - Analyze a camera feed for wildfire indicators
- `GET /api/cameras/status` - Get camera system connection status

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

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — mounts CORS, JSON/urlencoded parsing, routes at `/api`
- Routes: `src/routes/index.ts` mounts sub-routers
- Depends on: `@workspace/db`, `@workspace/api-zod`

### `artifacts/wildfire-watch` (`@workspace/wildfire-watch`)

React + Vite frontend for the WildfireWatch application. Uses Leaflet for mapping, Recharts for data visualization, and React Query for API calls.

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
