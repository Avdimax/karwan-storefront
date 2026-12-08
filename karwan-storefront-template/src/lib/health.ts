// Liveness/readiness probe logic for GET /api/health. Pure + injectable so it is unit-testable.
//
// Cheap by design: one `SELECT 1`, a hard timeout, and a short result cache so a flood of
// requests (monitors, load-balancer probes, or an attacker) costs at most one query per TTL.

export interface HealthBody {
  ok: boolean;
  db: "up" | "down";
  /** Short commit sha, only when GIT_SHA is set in the environment. */
  sha?: string;
}

export interface HealthResult {
  status: 200 | 503;
  body: HealthBody;
}

export interface HealthDeps {
  /** Runs the cheap DB probe (e.g. `SELECT 1`); must reject when the DB is unreachable. */
  probe: () => Promise<unknown>;
  gitSha?: string | undefined;
  timeoutMs?: number;
  now?: () => number;
  log?: (msg: string) => void;
}

const TIMEOUT_MS = 3000;
export const HEALTH_CACHE_TTL_MS = 2000;

function shortSha(v: string | undefined): string | undefined {
  const s = v?.trim();
  return s && /^[0-9a-zA-Z._-]+$/.test(s) ? s.slice(0, 7) : undefined;
}

export async function checkHealth(deps: HealthDeps): Promise<HealthResult> {
  const sha = shortSha(deps.gitSha);
  const withSha = (b: HealthBody): HealthBody => (sha ? { ...b, sha } : b);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      deps.probe(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("db probe timed out")), deps.timeoutMs ?? TIMEOUT_MS);
      }),
    ]);
    return { status: 200, body: withSha({ ok: true, db: "up" }) };
  } catch (e) {
    // Never echo the error (it can contain the connection string); log it server-side only.
    (deps.log ?? console.error)(`health: database check failed: ${e instanceof Error ? e.message.split("\n").pop() : "unknown error"}`);
    return { status: 503, body: withSha({ ok: false, db: "down" }) };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Wraps checkHealth with a tiny TTL cache that also coalesces concurrent calls. */
export function createCachedHealth(deps: HealthDeps, ttlMs = HEALTH_CACHE_TTL_MS) {
  const now = deps.now ?? Date.now;
  let at = 0;
  let inflight: Promise<HealthResult> | undefined;
  let last: HealthResult | undefined;
  return async function cachedHealth(): Promise<HealthResult> {
    if (last && now() - at < ttlMs) return last;
    if (inflight) return inflight;
    inflight = checkHealth(deps)
      .then((r) => {
        last = r;
        at = now();
        return r;
      })
      .finally(() => {
        inflight = undefined;
      });
    return inflight;
  };
}
