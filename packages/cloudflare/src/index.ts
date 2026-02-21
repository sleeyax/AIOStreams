import { Container, getContainer } from '@cloudflare/containers';
import { DurableObject } from 'cloudflare:workers';

export interface Env {
  SERVER: DurableObjectNamespace<AIOStreamsServer>;
  ASSETS: Fetcher;
  [key: string]: unknown;
}

// Env keys that are Worker bindings and should not be forwarded to the container.
const SKIP_ENV_KEYS = new Set(['SERVER', 'ASSETS']);

/**
 * Durable Object that manages the AIOStreams Express server container.
 * The container runs the full server (core + server packages) without
 * frontend static files (SERVE_FRONTEND=false).
 */
export class AIOStreamsServer extends Container<Env> {
  defaultPort = 3000;
  sleepAfter = '30m';

  constructor(ctx: DurableObject['ctx'], env: Env) {
    super(ctx, env);

    const vars: Record<string, string> = {
      SERVE_FRONTEND: 'false',
    };

    for (const [key, value] of Object.entries(env)) {
      if (
        !SKIP_ENV_KEYS.has(key) &&
        typeof value === 'string' &&
        value !== ''
      ) {
        vars[key] = value;
      }
    }

    // Default PORT if not set via env
    vars.PORT ??= '3000';

    this.envVars = vars;
  }

  override onStart(): void {
    console.log('AIOStreams server container started');
  }

  override onStop(): void {
    console.log('AIOStreams server container stopped');
  }

  override onError(error: unknown): void {
    console.error('AIOStreams server container error:', error);
  }
}

/**
 * Routes that should be forwarded to the backend container.
 * Everything else is served from the static frontend assets.
 */
const BACKEND_PATH_PREFIXES = [
  '/api/',
  '/builtins/',
  '/chilllink/',
  '/static/',
  '/stremio/manifest.json',
  '/stremio/stream/',
  '/stremio/u/',
  '/stremio/meta/',
  '/stremio/catalog/',
  '/stremio/subtitles/',
  '/stremio/addon_catalog/',
];

function shouldRouteToBackend(pathname: string): boolean {
  // Exact matches
  if (pathname === '/' || pathname === '/logo.png') {
    return false;
  }

  // Backend path prefixes
  for (const prefix of BACKEND_PATH_PREFIXES) {
    if (pathname.startsWith(prefix)) {
      return true;
    }
  }

  // /stremio/:uuid/:encryptedPassword/* routes (authenticated stremio routes)
  // These have at least 3 segments after /stremio/
  const stremioMatch = pathname.match(
    /^\/stremio\/[^/]+\/[^/]+\/(stream|manifest\.json|meta|catalog|subtitles|addon_catalog|configure\.txt)/
  );
  if (stremioMatch) {
    // configure is served by assets, but configure.txt + other routes go to backend
    return true;
  }

  // Legacy routes: /:config/stream/:type/:id.json and /:config/configure
  if (
    pathname.match(/^\/[^/]+\/stream\/[^/]+\/[^/]+\.json$/) ||
    pathname.match(/^\/[^/]+\/configure$/)
  ) {
    return true;
  }

  return false;
}

export default {
  async fetch(
    request: Request,
    env: Env,
    _ctx: ExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (shouldRouteToBackend(pathname)) {
      const container = getContainer(env.SERVER);
      return container.fetch(request);
    }

    // Serve static frontend assets (/_next/*, /assets/*, /stremio/configure, etc.)
    // The assets binding handles SPA fallback via not_found_handling: "single-page-application"
    return env.ASSETS.fetch(request);
  },
};
