# @aiostreams/cloudflare

Cloudflare Workers + Containers deployment for AIOStreams.

## Overview

This package deploys AIOStreams on Cloudflare using two components:

- **Worker** (`src/index.ts`) — lightweight edge router that inspects each request's pathname and forwards it to either the backend container or the static frontend assets.
- **Container** (`container/Dockerfile`) — runs the Express server (`@aiostreams/server` + `@aiostreams/core`) inside a [Cloudflare Container](https://developers.cloudflare.com/containers/). Auto-sleeps after 30 minutes of inactivity.

```
                    ┌─────────────────────────┐
  request ──────────▶   Cloudflare Worker    │
                    │   (edge router)         │
                    └───────┬─────────┬───────┘
                            │         │
               backend      │         │  everything else
               routes       │         │
                            ▼         ▼
                   ┌──────────┐  ┌──────────────┐
                   │ Container│  │ ASSETS       │
                   │ (Express)│  │ (Next.js SPA)│
                   └──────────┘  └──────────────┘
```

## Development

Start the local development with Wrangler (requires Docker to be installed on your system):

```sh
pnpm run dev:cf
```

Environment variables go in `.dev.vars` (gitignored). See `.env.sample` at the repo root for reference.

## Production

### Prerequisites

- Cloudflare account with Workers Paid plan (required for Containers)
- Postgres database (you can use a free-tier platform like Neon or Supabase)
- A `.dev.vars.production` file with production secrets (gitignored)

### Required secrets

Create `.dev.vars.production` with at minimum:

```env
DATABASE_URI=<postgres connection string>
SECRET_KEY=<32-char hex key>
BASE_URL=<public URL of the deployment>
```

### Deploy

To deploy to Cloudflare Workers, run:

```sh
pnpm run deploy:cf
```

This builds all packages and then deploys to Cloudflare.

### Configuration

All worker/container configuration lives in `wrangler.jsonc`.
