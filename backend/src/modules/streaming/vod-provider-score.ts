import mongoose from 'mongoose';
import VodProviderStat, {
  type VodEntityKind,
  type VodProviderOutcome,
} from '../../models/VodProviderStat';

const REFRESH_MS = 60_000;
const EWMA_ALPHA = 0.2;
const SCORE_FLOOR = 0.02;
const SCORE_CEIL = 0.98;
const NEUTRAL_SCORE = 0.5;
const STALE_AFTER_MS = 72 * 3_600_000;

export const KNOWN_VOD_PROVIDERS = [
  'mongodb',
  'direct',
  'frenchstream',
  'afroland',
  'doodstream',
  'frenchanime',
  'otaku',
  'oha',
  'fawesome',
  'streamtape',
  'vidlink',
  'torrserver',
] as const;

export const KNOWN_VOD_HOSTS = [
  'uqload',
  'vidzy',
  'fsvid',
  'doodstream',
  'voe',
  'streamtape',
  'luluv',
  'generic',
] as const;

interface Snapshot {
  ewma: number;
  avgLatencyMs: number;
  attempts: number;
  directOk: number;
  embedOnly: number;
  failures: number;
  lastOutcome?: VodProviderOutcome;
  lastError?: string;
  lastAttemptAt?: number;
  lastOkAt?: number;
  lastKoAt?: number;
}

export interface VodProviderScore extends Snapshot {
  kind: VodEntityKind;
  source: string;
  score: number;
  cooldownUntil?: number;
}

const stats = new Map<string, Snapshot>();
const cooldowns = new Map<string, number>();
let loadedAt = 0;
let loading: Promise<void> | null = null;

function keyOf(kind: VodEntityKind, source: string): string {
  return `${kind}:${source}`;
}

function dbReady(): boolean {
  return mongoose.connection.readyState === 1;
}

const clamp = (score: number) => Math.min(SCORE_CEIL, Math.max(SCORE_FLOOR, score));

export function normalizeVodHostName(urlOrHost: string): string {
  const s = urlOrHost.toLowerCase();
  if (s.includes('uqload')) return 'uqload';
  if (s.includes('vidzy')) return 'vidzy';
  if (s.includes('fsvid')) return 'fsvid';
  if (/dood|playmogo|d000/.test(s)) return 'doodstream';
  if (s.includes('voe') || s.includes('trakx')) return 'voe';
  if (s.includes('streamtape')) return 'streamtape';
  if (s.includes('luluv') || s.includes('lulu')) return 'luluv';
  return 'generic';
}

export function setVodCooldown(kind: VodEntityKind, source: string, untilMs: number): void {
  const key = keyOf(kind, source);
  if (untilMs <= Date.now()) {
    cooldowns.delete(key);
  } else {
    cooldowns.set(key, untilMs);
  }
}

export async function refreshVodProviderStats(force = false): Promise<void> {
  if (!force && Date.now() - loadedAt < REFRESH_MS) return;
  if (loading) return loading;
  if (!dbReady()) return;

  loading = (async () => {
    try {
      const rows = await VodProviderStat.find().lean();
      const now = Date.now();
      for (const row of rows) {
        const kind = row.kind === 'host' ? 'host' : 'provider';
        const source = String(row.source);
        const lastAttemptAt = row.lastAttemptAt ? new Date(row.lastAttemptAt).getTime() : 0;
        if (lastAttemptAt && now - lastAttemptAt > STALE_AFTER_MS) {
          stats.delete(keyOf(kind, source));
          continue;
        }
        stats.set(keyOf(kind, source), {
          ewma: typeof row.ewma === 'number' ? row.ewma : NEUTRAL_SCORE,
          avgLatencyMs: typeof row.avgLatencyMs === 'number' ? row.avgLatencyMs : 0,
          attempts: row.attempts ?? 0,
          directOk: row.directOk ?? 0,
          embedOnly: row.embedOnly ?? 0,
          failures: row.failures ?? 0,
          lastOutcome: row.lastOutcome,
          lastError: row.lastError,
          lastAttemptAt: lastAttemptAt || undefined,
          lastOkAt: row.lastOkAt ? new Date(row.lastOkAt).getTime() : undefined,
          lastKoAt: row.lastKoAt ? new Date(row.lastKoAt).getTime() : undefined,
        });
      }
      loadedAt = now;
    } catch (error) {
      console.warn('[vod-score] stats providers indisponibles:', (error as Error)?.message);
    }
  })().finally(() => {
    loading = null;
  });

  return loading;
}

export function recordVodOutcome(
  kind: VodEntityKind,
  source: string,
  outcome: VodProviderOutcome,
  opts?: { latencyMs?: number; error?: string },
): void {
  const key = keyOf(kind, source);
  const previous = stats.get(key);
  const now = Date.now();
  const value = outcome === 'direct' ? 1 : outcome === 'embed' ? 0.6 : 0;
  const ewma = (previous?.ewma ?? NEUTRAL_SCORE) + EWMA_ALPHA * (value - (previous?.ewma ?? NEUTRAL_SCORE));
  const latency = typeof opts?.latencyMs === 'number' && opts.latencyMs >= 0 ? opts.latencyMs : undefined;
  const avgLatencyMs = latency !== undefined
    ? previous?.avgLatencyMs
      ? Math.round(previous.avgLatencyMs + EWMA_ALPHA * (latency - previous.avgLatencyMs))
      : Math.round(latency)
    : (previous?.avgLatencyMs ?? 0);
  const cleanError = opts?.error ? opts.error.slice(0, 160) : undefined;

  const next: Snapshot = {
    ewma,
    avgLatencyMs,
    attempts: (previous?.attempts ?? 0) + 1,
    directOk: (previous?.directOk ?? 0) + (outcome === 'direct' ? 1 : 0),
    embedOnly: (previous?.embedOnly ?? 0) + (outcome === 'embed' ? 1 : 0),
    failures: (previous?.failures ?? 0) + (outcome === 'fail' ? 1 : 0),
    lastOutcome: outcome,
    lastError: outcome === 'fail' ? (cleanError || previous?.lastError) : undefined,
    lastAttemptAt: now,
    lastOkAt: outcome === 'fail' ? previous?.lastOkAt : now,
    lastKoAt: outcome === 'fail' ? now : previous?.lastKoAt,
  };
  stats.set(key, next);

  if (!dbReady()) return;
  VodProviderStat.updateOne(
    { kind, source },
    {
      $inc: {
        attempts: 1,
        directOk: outcome === 'direct' ? 1 : 0,
        embedOnly: outcome === 'embed' ? 1 : 0,
        failures: outcome === 'fail' ? 1 : 0,
      },
      $set: {
        ewma,
        avgLatencyMs,
        lastOutcome: outcome,
        lastAttemptAt: new Date(now),
        ...(outcome === 'fail'
          ? { lastKoAt: new Date(now), ...(cleanError ? { lastError: cleanError } : {}) }
          : { lastOkAt: new Date(now), lastError: '' }),
      },
      $setOnInsert: { kind, source },
    },
    { upsert: true },
  ).catch((error) => {
    console.warn(`[vod-score] stats ${key} non persistées:`, (error as Error)?.message);
  });
}

function listByKind(kind: VodEntityKind, defaults: readonly string[]): VodProviderScore[] {
  const names = new Set<string>(defaults);
  for (const k of stats.keys()) {
    if (k.startsWith(`${kind}:`)) names.add(k.slice(kind.length + 1));
  }
  const now = Date.now();
  return Array.from(names)
    .map((source) => {
      const key = keyOf(kind, source);
      const snapshot = stats.get(key);
      const cd = cooldowns.get(key);
      return {
        kind,
        source,
        score: snapshot ? clamp(snapshot.ewma) : NEUTRAL_SCORE,
        ewma: snapshot?.ewma ?? NEUTRAL_SCORE,
        avgLatencyMs: snapshot?.avgLatencyMs ?? 0,
        attempts: snapshot?.attempts ?? 0,
        directOk: snapshot?.directOk ?? 0,
        embedOnly: snapshot?.embedOnly ?? 0,
        failures: snapshot?.failures ?? 0,
        lastOutcome: snapshot?.lastOutcome,
        lastError: snapshot?.lastError,
        lastAttemptAt: snapshot?.lastAttemptAt,
        lastOkAt: snapshot?.lastOkAt,
        lastKoAt: snapshot?.lastKoAt,
        cooldownUntil: cd && cd > now ? cd : undefined,
      };
    })
    .sort((a, b) => b.score - a.score || b.attempts - a.attempts);
}

export async function listVodProviderScores(): Promise<{
  providers: VodProviderScore[];
  hosts: VodProviderScore[];
}> {
  await refreshVodProviderStats();
  return {
    providers: listByKind('provider', KNOWN_VOD_PROVIDERS),
    hosts: listByKind('host', KNOWN_VOD_HOSTS),
  };
}
