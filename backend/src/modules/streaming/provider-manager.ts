import axios from 'axios';
import { spawn } from 'child_process';
import path from 'path';
import { StreamingProvider, StreamQuery } from './providers/provider.interface';
import { MongoDBProvider } from './providers/mongodb.provider';
import { DoodStreamProvider } from './providers/doodstream.provider';
import { DirectProvider } from './providers/direct.provider';
import { FrenchStreamProvider } from './providers/frenchstream.provider';
import { AfrolandProvider } from './providers/afroland.provider';
import { OtakuProvider } from './providers/otaku.provider';
import { OhaProvider } from './providers/oha.provider';
import { FrenchAnimeProvider } from './providers/frenchanime.provider';
import { StreamtapeProvider } from './providers/streamtape.provider';
import { FawesomeProvider } from './providers/fawesome.provider';
import { VidLinkProvider } from './providers/vidlink.provider';
import { TorrServerProvider } from './providers/torrserver.provider';
import { resolveDirectFromEmbed } from './providers/direct-enricher';
import { isDeadEmbedPage } from './providers/direct-scraper';
import { cacheTtlFor, isEmbedOrHtml, normalizeDirectUrl } from '../../utils/stream-result';
import { CachedStream, streamCache, getCacheKey } from '../../utils/stream-cache';
import { getSignedLinkTtlSeconds } from '../../utils/link-ttl';
import { recordVodOutcome, setVodCooldown } from './vod-provider-score';
import tmdbClient from '../../config/tmdb';
import ProviderCatalogItem from '../../models/ProviderCatalogItem';

const VALIDATION_TIMEOUT = 5000;
const PROVIDER_TIMEOUT = 10000;
/** Budget d'extraction d'URL directe (embed → HLS/MP4) après un provider gagnant. */
const ENRICH_TIMEOUT = 15000;
const OTAKU_TIMEOUT = 25000;
const OHA_TIMEOUT = 25000;
// FrenchStream enchaîne la recherche + la page série + plusieurs hébergeurs
// (Vidzy peut mettre ~10 s avant timeout). 10 s ne suffisent pas.
const FRENCHSTREAM_TIMEOUT = 30000;
const TORRENT_TIMEOUT = 60_000;
const OHA_CACHE_TTL = 30 * 60 * 1000;
const CIRCUIT_BREAKER_THRESHOLD = 3;
const CIRCUIT_BREAKER_COOLDOWN = 60_000;

interface ProviderAttempt {
  provider: string;
  /**
   * - 'success' : URL directe jouable (ou embed d'un hôte non scrapable).
   * - 'weak'    : embed scrapable dont rien de jouable n'a pu être extrait
   *               (fichier mort / timeout). On continue la chaîne et on ne
   *               garde ce résultat qu'en dernier recours.
   * - 'skip' / 'fail' / 'error' : provider inutilisable.
   */
  status: 'success' | 'weak' | 'skip' | 'fail' | 'error';
  reason?: string;
  result?: any;
}

interface ProviderHealth {
  consecutiveFailures: number;
  lastFailureTime: number;
  cooldownUntil: number;
}

/** Cache court pour un résultat « weak » (embed sans URL directe jouable). */
const WEAK_CACHE_TTL = 10 * 60 * 1000;

/**
 * Les hébergeurs signent leurs URL pour quelques heures seulement (Vidzy
 * `e=14400` → 4 h). Un lien mort relu dans le cache est renvoyé tel quel au
 * client : le CDN répond alors un 403 (page nginx) au moment du téléchargement.
 * On garde donc une marge de sécurité avant expiration.
 */
const LINK_SAFETY_MARGIN_SECONDS = 120;
/** Les pages embed mortes sont mémorisées brièvement pour éviter 5 GET identiques. */
const EMBED_VALIDATION_TTL = 5 * 60 * 1000;
const embedValidationCache = new Map<string, { valid: boolean; at: number }>();

/** TTL restant (ms) d'un résultat, borné par la signature la plus courte. */
function signedLinkTtlMs(result: CachedStream): number | null {
  const ttls = [result.directUrl, result.downloadUrl]
    .map((url) => getSignedLinkTtlSeconds(url))
    .filter((ttl): ttl is number => ttl !== null);
  if (ttls.length === 0) return null;
  return (Math.min(...ttls) - LINK_SAFETY_MARGIN_SECONDS) * 1000;
}

/** Un résultat dont la signature est (presque) expirée ne vaut plus rien. */
function isCachedStreamFresh(result: CachedStream): boolean {
  const ttl = signedLinkTtlMs(result);
  return ttl === null || ttl > 0;
}

/** Transforme la tentative gagnante en résultat mis en cache. */
function toCachedStream(attempt: ProviderAttempt): CachedStream {
  const r = attempt.result;
  const directUrl = normalizeDirectUrl(r?.directUrl);
  const isDirectMp4 = r?.directType === 'mp4' && directUrl;
  return {
    provider: attempt.provider,
    embedUrl: attempt.reason!,
    directUrl,
    directType: directUrl ? r?.directType : undefined,
    downloadUrl: isDirectMp4 ? directUrl : (r?.downloadUrl && !isEmbedOrHtml(r.downloadUrl) ? r.downloadUrl : undefined),
    referer: directUrl ? r?.referer : undefined,
  };
}

function cacheResult(key: string, result: CachedStream): void {
  const ttlCap = cacheTtlFor(result, { weakTtl: WEAK_CACHE_TTL, ohaTtl: OHA_CACHE_TTL });
  const linkTtl = signedLinkTtlMs(result);

  // Le cache ne doit jamais survivre à la signature du lien : au-delà, le CDN
  // répond 403 et le client affiche une page d'erreur au téléchargement.
  if (linkTtl !== null) {
    if (linkTtl <= 0) {
      console.warn(`[StreamCache] Résultat ${result.provider} non mis en cache : signature déjà expirée`);
      return;
    }
    streamCache.set(key, result, {
      ttl: ttlCap !== undefined ? Math.min(ttlCap, linkTtl) : linkTtl,
    });
    return;
  }

  streamCache.set(key, result, ttlCap !== undefined ? { ttl: ttlCap } : undefined);
}

export class ProviderManager {
  private providers: StreamingProvider[];
  private health: Map<string, ProviderHealth> = new Map();
  /** Déduplication des résolutions en vol pour éviter les doubles scrapes parallèles. */
  private inflight = new Map<string, Promise<CachedStream | null>>();
  /** Debounce : évite de re-scraper le même contenu plusieurs fois en // */
  private pendingScrapes = new Set<string>();

  constructor() {
    this.providers = this.buildProviders();
  }

  private buildProviders(): StreamingProvider[] {
    return [
      // 1. Base Chillers prioritaire juste après le cache LRU (2ms).
      //    MongoDB renvoie un embed : enrichStreamResult() lance ensuite le
      //    direct scraper dessus pour obtenir l'URL HLS/MP4 (direct-enricher).
      new MongoDBProvider(),
      new DirectProvider(),       // 2. Direct Scraper / HLS direct
      new FrenchStreamProvider(), // 3. VF / VOSTFR Scraper
      // 4. AfrolandTV (Nollywood / Afrique) : recherche par titre sur l'API
      //    Ottera puis HLS Kaltura direct. Placé après FrenchStream pour
      //    préserver la priorité VF.
      new AfrolandProvider(),
      new DoodStreamProvider(),
      new FrenchAnimeProvider(), // Épisodes VF/VOSTFR du catalogue French Anime (W16).
      new OtakuProvider(),
      // 4b. OHA VOD : résolution TMDB → embed → HLS/MP4 relayé par le backend
      //     (le jeton final est lié à l'IP du résolveur). Sources FR uniquement.
      new OhaProvider(),
      // 5. Fawesome TV : API mp4/hls directe (Cachefly), match de titre strict.
      //    Catalogue films uniquement.
      new FawesomeProvider(),
      // 6. Liens Streamtape déjà présents en base (Movie/Serie.streamtapeCode).
      //    Lecture seule depuis Mongo : aucun coût réseau, ne peut donc pas
      //    ralentir la chaîne si le lien est absent.
      new StreamtapeProvider(),
      // 7. Fallback iframe TMDB (aucune URL directe) : dernier recours avant
      //    le P2P quand aucun provider direct n'a abouti.
      new VidLinkProvider(),
      // Fallback de dernier recours : P2P (lent à démarrer), uniquement
      // utilisé quand tous les providers classiques ont échoué.
      new TorrServerProvider(),
    ];
    // NB : OmniSaveProvider / FlemmixProvider n'existent plus depuis le
    // déplacement vers modules/streaming : OmniSave ne renvoie plus aucun
    // lien libre (tous VIP) et Flemmix a changé de domaine (flemmix.party →
    // neufneuf.space, route /xfsearch/ en 404). AnimeKaiProvider n'est pas
    // non plus enregistré — animekai.to ne résout plus (NXDOMAIN) et aucun
    // client ne passe type:'anime'.
  }

  async getMovieStream(query: StreamQuery, opts?: { only?: string[] }): Promise<CachedStream | null> {
    return this.resolveStream('movie', query, opts);
  }

  async getEpisodeStream(query: StreamQuery, opts?: { only?: string[] }): Promise<CachedStream | null> {
    return this.resolveStream('episode', query, opts);
  }

  private readFreshCachedStream(cacheKey: string, label: string, only?: string[]): CachedStream | null {
    const cached = streamCache.get(cacheKey);
    if (!cached) return null;
    if (!isCachedStreamFresh(cached)) {
      console.warn(`[StreamCache] Entrée expirée purgée (${label}, ${cached.provider}) → nouvelle résolution`);
      streamCache.delete(cacheKey);
      return null;
    }
    if (cached.directUrl && /\/(taunt|promo|troll)\//i.test(cached.directUrl)) {
      streamCache.delete(cacheKey);
      return null;
    }
    if (only && !only.includes(cached.provider)) return null;
    return cached;
  }

  private async resolveStream(
    type: 'movie' | 'episode',
    query: StreamQuery,
    opts?: { only?: string[] },
  ): Promise<CachedStream | null> {
    const lang = query.language || 'fr';
    const baseCacheKey = getCacheKey(
      type,
      query.tmdbId,
      type === 'episode' ? query.season : undefined,
      type === 'episode' ? query.episode : undefined,
      query.isPremium,
      lang,
    );
    const effectiveCacheKey = query.preferMp4 ? `${baseCacheKey}:mp4` : baseCacheKey;
    const label = type === 'episode'
      ? `épisode ${query.tmdbId} S${query.season}E${query.episode}`
      : `movie ${query.tmdbId}`;

    // ── Cache LRU ───────────────────────────────────────────────────────────
    const cachedExact = this.readFreshCachedStream(effectiveCacheKey, label, opts?.only);
    if (cachedExact) {
      console.log(`[Stream] Cache hit for ${label} (${cachedExact.provider})`);
      return cachedExact;
    }
    // En mode téléchargement (preferMp4), un cache streaming déjà en MP4 direct est réutilisable.
    if (query.preferMp4) {
      const streamCached = this.readFreshCachedStream(baseCacheKey, label, opts?.only);
      if (streamCached?.directType === 'mp4' && streamCached.directUrl) {
        console.log(`[Stream] Cache hit MP4 réutilisé pour ${label} (${streamCached.provider})`);
        return streamCached;
      }
    }

    const onlyKey = opts?.only ? [...opts.only].sort().join(',') : '*';
    const inflightKey = `${effectiveCacheKey}:only=${onlyKey}`;
    const existing = this.inflight.get(inflightKey);
    if (existing) {
      console.log(`[Stream] Requête en vol dédupliquée pour ${label} (${inflightKey})`);
      return existing;
    }

    const workQuery: StreamQuery = { ...query };
    const task = this.executeProviderChain(type, workQuery, effectiveCacheKey, label, opts)
      .finally(() => {
        this.inflight.delete(inflightKey);
      });

    this.inflight.set(inflightKey, task);
    return task;
  }

  private async executeProviderChain(
    type: 'movie' | 'episode',
    query: StreamQuery,
    cacheKey: string,
    label: string,
    opts?: { only?: string[] },
  ): Promise<CachedStream | null> {
    await this.enrichQueryTitles(query);

    const attempts: ProviderAttempt[] = [];
    let weak: ProviderAttempt | null = null;
    const activeProviders = await this.filterProviders(query, opts?.only);
    const tag = type === 'episode' ? 'Episode' : 'Movie';

    for (const provider of activeProviders) {
      const attempt = await this.tryProvider(provider, type, query);
      attempts.push(attempt);
      console.log(`[Stream] ${tag} provider "${provider.name}" → ${attempt.status}${attempt.status === 'error' && attempt.reason ? ` (${attempt.reason})` : ''}`);
      if (attempt.status === 'success') {
        console.log(
          `[Stream] ${tag} stream found via "${provider.name}" after ${attempts.length} attempt(s)`
        );
        const result = toCachedStream(attempt);
        if (!opts?.only) {
          cacheResult(cacheKey, result);
        }
        return result;
      }
      // Embed sans URL directe jouable : on continue la chaîne (frenchstream,
      // torrents…) et on ne garde ce résultat qu'en dernier recours.
      if (attempt.status === 'weak') {
        // VidLink (iframe TMDB) clôt la chaîne et reste le dernier recours :
        // il remplace un weak antérieur (embed souvent mort), mais ne doit
        // jamais empêcher un provider direct d'être tenté avant lui. Inutile
        // aussi de payer le P2P TorrServer (budget 50 s) pour retomber sur la
        // même iframe.
        if (attempt.provider === 'vidlink') {
          weak = attempt;
          break;
        }
        if (!weak) weak = attempt;
      }
    }

    if (weak) {
      console.warn(
        `[Stream] Aucun provider jouable pour ${label}, dernier recours "${weak.provider}" (embed sans directUrl) — cache court`
      );
      const result = toCachedStream(weak);
      if (!opts?.only) {
        streamCache.set(cacheKey, result, { ttl: WEAK_CACHE_TTL });
      }
      return result;
    }

    console.error(
      `[Stream] All providers failed for ${tag.toLowerCase()} query "${query.title || query.tmdbId}"${type === 'episode' ? ` S${query.season}E${query.episode}` : ''}:`,
      attempts.map(a => `${a.provider}=${a.status}${a.reason ? ` (${a.reason})` : ''}`).join(', ')
    );
    return null;
  }

  private async enrichQueryTitles(query: StreamQuery): Promise<void> {
    try {
      if (!query.tmdbId && query.title) {
        const searchPath = (query.type === 'tv' || query.season !== undefined) ? '/search/tv' : '/search/movie';
        const { data: searchData } = await tmdbClient.get(`${searchPath}?query=${encodeURIComponent(query.title)}&language=fr`);
        if (searchData?.results?.[0]) {
          const first = searchData.results[0];
          query.tmdbId = first.id;
          query.frenchTitle = first.title || first.name;
          query.originalTitle = first.original_title || first.original_name;
        }
      }

      if (query.type === 'anime') {
        query.isAnime = true;
      }

      if (query.tmdbId) {
        if (query.type === 'tv' || query.season !== undefined) {
          const { data } = await tmdbClient.get(`/tv/${query.tmdbId}?language=fr`);
          if (data) {
            query.frenchTitle = data.name || data.original_name;
            query.originalTitle = query.originalTitle || data.original_name;
            if (!query.title) query.title = query.frenchTitle;
            if (!query.year && data.first_air_date) {
              const y = new Date(data.first_air_date).getFullYear();
              if (!isNaN(y)) query.year = y;
            }
            if (data.genres?.some((g: any) => g.id === 16)) {
              query.isAnime = true;
            }
          }
        } else {
          const { data } = await tmdbClient.get(`/movie/${query.tmdbId}?language=fr`);
          if (data) {
            query.frenchTitle = data.title || data.original_title;
            query.originalTitle = query.originalTitle || data.original_title;
            if (!query.title) query.title = query.frenchTitle;
            if (!query.year && data.release_date) {
              const y = new Date(data.release_date).getFullYear();
              if (!isNaN(y)) query.year = y;
            }
            if (data.genres?.some((g: any) => g.id === 16)) {
              query.isAnime = true;
            }
          }
        }

        if (!query.isAnime) {
          const isOtaku = await ProviderCatalogItem.exists({ tmdbId: query.tmdbId, provider: 'otaku', active: true }).catch(() => null);
          if (isOtaku) query.isAnime = true;
        }
      }
    } catch (_) {}
  }

  private isCircuitBroken(name: string): boolean {
    const h = this.health.get(name);
    if (!h) return false;
    if (Date.now() < h.cooldownUntil) return true;
    if (h.consecutiveFailures >= CIRCUIT_BREAKER_THRESHOLD) {
      if (Date.now() - h.lastFailureTime > CIRCUIT_BREAKER_COOLDOWN) {
        this.health.delete(name);
        return false;
      }
      return true;
    }
    return false;
  }

  private recordFailure(name: string): void {
    const h = this.health.get(name) || {
      consecutiveFailures: 0,
      lastFailureTime: 0,
      cooldownUntil: 0,
    };
    h.consecutiveFailures++;
    h.lastFailureTime = Date.now();
    if (h.consecutiveFailures >= CIRCUIT_BREAKER_THRESHOLD) {
      h.cooldownUntil = Date.now() + CIRCUIT_BREAKER_COOLDOWN;
      setVodCooldown('provider', name, h.cooldownUntil);
      console.warn(
        `[Stream] Circuit breaker opened for "${name}" after ${h.consecutiveFailures} failures, cooling down for ${CIRCUIT_BREAKER_COOLDOWN / 1000}s`
      );
    }
    this.health.set(name, h);
  }

  private recordSuccess(name: string): void {
    const h = this.health.get(name);
    if (h) {
      h.consecutiveFailures = 0;
      h.cooldownUntil = 0;
    }
    setVodCooldown('provider', name, 0);
  }

  private async tryProvider(
    provider: StreamingProvider,
    type: 'movie' | 'episode',
    query: StreamQuery
  ): Promise<ProviderAttempt> {
    if (this.isCircuitBroken(provider.name)) {
      console.warn(`[Stream] Provider "${provider.name}" ignoré: circuit breaker actif`);
      return {
        provider: provider.name,
        status: 'skip',
        reason: 'circuit breaker cooldown',
      };
    }

    const controller = new AbortController();
    const timeout =
      provider.name === 'otaku'
        ? OTAKU_TIMEOUT
        : provider.name === 'oha'
          ? OHA_TIMEOUT
          : provider.name === 'frenchstream'
            ? FRENCHSTREAM_TIMEOUT
            : provider.name === 'torrserver'
              ? TORRENT_TIMEOUT
              : PROVIDER_TIMEOUT;
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    const t0 = Date.now();

    try {
      const result = await (type === 'movie'
        ? provider.getMovieStream(query)
        : provider.getEpisodeStream(query));

      if (!result || !result.embedUrl) {
        // "Pas de résultat" = contenu absent de ce provider (cas NORMAL),
        // ce n'est PAS une panne : on ne déclenche pas le circuit breaker,
        // sinon les recherches de contenus non stockés le feraient sauter
        // et pénaliseraient les contenus réellement disponibles.
        return {
          provider: provider.name,
          status: 'skip',
          reason: 'no result returned',
        };
      }

      // Skip validation for MongoDB and TorrServer — URLs are generated by
      // our own services (no external liveness check needed; a HEAD on the
      // transcode endpoint would spawn a full FFmpeg process).
      const valid =
        provider.name === 'mongodb' ||
        provider.name === 'torrserver' ||
        provider.name === 'oha' ||
        (await this.validateUrl(result.embedUrl, result.referer));

      if (valid) {
        // MongoDB (et les autres embeds) ne renvoient pas d'URL directe :
        // on enrichit AVANT de figer le résultat en cache, sans bouger les
        // providers — MongoDB reste premier. Un embed dont rien de jouable n'a
        // pu être extrait est marqué 'weak' : la chaîne continue.
        const { result: enriched, weak } = await this.enrichStreamResult(
          result,
          provider.name,
          Boolean(query.preferMp4),
        );
        this.recordSuccess(provider.name);
        const latencyMs = Date.now() - t0;
        const hasDirect = Boolean(enriched?.directUrl && !isEmbedOrHtml(enriched.directUrl));
        recordVodOutcome('provider', provider.name, weak ? 'fail' : hasDirect ? 'direct' : 'embed', {
          latencyMs,
          error: weak ? 'embed non résolu' : undefined,
        });
        return {
          provider: provider.name,
          status: weak ? 'weak' : 'success',
          reason: enriched.embedUrl,
          result: enriched,
        };
      } else {
        // Un lien rejeté = fichier mort côté hébergeur (ex. Otaku renvoie un
        // playmogo « Video not found »), pas une panne du provider : comme pour
        // un « no result », on ne touche pas au circuit breaker, sinon 3 contenus
        // expirés suffisent à priver le provider de toute la chaîne pendant 60 s.
        this.triggerReScrape(query.title || String(query.tmdbId), type, query.episode);
        recordVodOutcome('provider', provider.name, 'fail', {
          latencyMs: Date.now() - t0,
          error: 'validation failed',
        });
        return {
          provider: provider.name,
          status: 'fail',
          reason: 'URL validation failed, re-scraping triggered',
        };
      }
    } catch (err: any) {
      this.recordFailure(provider.name);
      const msg = err?.name === 'AbortError'
        ? `timeout (${timeout}ms)`
        : err?.message || 'unknown error';
      recordVodOutcome('provider', provider.name, 'fail', {
        latencyMs: Date.now() - t0,
        error: msg,
      });
      return {
        provider: provider.name,
        status: 'error',
        reason: msg,
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Enrichit un résultat qui n'a que `embedUrl` (MongoDB, Doodstream, …) en
   * y ajoutant `directUrl` / `directType` / `referer` via le direct scraper.
   *
   * - Ne s'applique pas aux providers qui exposent déjà un directUrl
   *   (DirectProvider, FrenchStream, TorrServer).
   * - `weak: true` → l'embed est scrapable mais rien de jouable n'a été trouvé
   *   (fichier supprimé/expiré, timeout, anti-bot). L'appelant continue alors
   *   la chaîne de providers au lieu de servir un lecteur mort.
   */
  private async enrichStreamResult(
    result: any,
    providerName: string,
    preferMp4 = false,
  ): Promise<{ result: any; weak: boolean }> {
    // Le provider a déjà tenté (et raté) la résolution de cet embed : le
    // rejouer ici ne ferait que doubler les timeouts (Vidzy ~10 s).
    if (result?.enrichSkipped) {
      return { result, weak: true };
    }

    if (result?.directUrl && /\/(taunt|promo|troll)\//i.test(result.directUrl)) {
      delete result.directUrl;
      delete result.directType;
    }
    if (!result || result.directUrl || !result.embedUrl) return { result, weak: false };

    try {
      const outcome = await resolveDirectFromEmbed(result.embedUrl, {
        preferHls: !preferMp4,
        timeoutMs: ENRICH_TIMEOUT,
      });

      if (outcome.status === 'ok') {
        console.log(
          `[Stream] "${providerName}" enrichi → ${outcome.directType} (${outcome.directUrl.slice(0, 140)})`
        );
        return {
          result: {
            ...result,
            directUrl: outcome.directUrl,
            directType: outcome.directType,
            downloadUrl: outcome.directType === 'mp4' ? outcome.directUrl : result.downloadUrl,
            referer: outcome.referer || result.referer,
          },
          weak: false,
        };
      }

      // Hôte qu'on ne sait pas scraper (YouTube, VOE, …) : l'embed reste le
      // meilleur résultat disponible → compté comme une réussite.
      // Exception : VidLink est notre iframe TMDB de dernier recours. Pour la
      // TV sa sonde de contenu ne rejette jamais rien : le compter comme
      // « success » arrêtait la chaîne sur un lecteur potentiellement vide.
      if (outcome.status === 'unsupported') {
        return { result, weak: providerName === 'vidlink' };
      }

      console.warn(
        `[Stream] "${providerName}" embed non jouable → ${result.embedUrl.slice(0, 120)} (on continue la chaîne)`
      );
      return { result, weak: true };
    } catch (err: any) {
      console.warn(`[Stream] échec d'enrichissement "${providerName}": ${err?.message}`);
      return { result, weak: true };
    }
  }

  private sortProviders(query: StreamQuery, only?: string[]): StreamingProvider[] {
    const base = only ? this.providers.filter((p) => only.includes(p.name)) : this.providers;
    const isAnime = Boolean(query.isAnime || query.type === 'anime');

    if (isAnime && !only) {
      // Pour les animés :
      // 1. mongodb
      // 2. frenchanime (French Anime / catalogue W16)
      // 3. otaku (API OpenOtaku)
      // 4. frenchstream : placé AVANT les autres providers. Il renvoie un HLS
      //    direct là où VidLink ne sert qu'une iframe TMDB ; quand il était en
      //    dernier, VidLink (jamais rejeté pour la TV) le court-circuitait et
      //    les épisodes réellement disponibles chez FrenchStream tombaient sur
      //    une iframe morte (ex. Pokémon Horizons).
      // 5. puis les autres providers
      const animeOrder = ['mongodb', 'frenchanime', 'otaku', 'frenchstream'];
      const byName = new Map(this.providers.map((p) => [p.name, p]));

      const prioritized: StreamingProvider[] = [];
      for (const name of animeOrder) {
        const p = byName.get(name);
        if (p && p.supports(query)) prioritized.push(p);
      }

      const others: StreamingProvider[] = [];
      for (const p of this.providers) {
        if (!animeOrder.includes(p.name) && p.supports(query)) others.push(p);
      }

      return [...prioritized, ...others];
    }

    const supports: StreamingProvider[] = [];
    const fallback: StreamingProvider[] = [];

    for (const p of base) {
      if (p.supports(query)) {
        supports.push(p);
      } else {
        fallback.push(p);
      }
    }

    return [...supports, ...fallback];
  }

  private async filterProviders(query: StreamQuery, only?: string[]): Promise<StreamingProvider[]> {
    return this.sortProviders(query, only);
  }

  /**
   * Déclenche un re-scrape en arrière-plan de façon sécurisée.
   * - Utilise spawn() au lieu de exec() → pas d'injection shell possible
   * - Debounce via pendingScrapes → évite les appels en boucle
   */
  private triggerReScrape(title: string, type: 'movie' | 'episode', episode?: number): void {
    const typeArg = type === 'movie' ? 'movie' : 'series';
    const debounceKey = `${typeArg}:${title}`;

    if (this.pendingScrapes.has(debounceKey)) {
      console.log(`[Self-Healing] Re-scrape déjà en cours pour "${title}", ignoré`);
      return;
    }

    this.pendingScrapes.add(debounceKey);
    // Nettoyer le debounce après 5 minutes
    setTimeout(() => this.pendingScrapes.delete(debounceKey), 5 * 60 * 1000);

    const scriptPath = path.join(__dirname, '../scraping/core/on-demand-fetch.ts');

    // spawn() — arguments passés séparément, JAMAIS interpolés dans un shell
    const child = spawn(
      'npx',
      ['tsx', scriptPath, title, typeArg, String(episode ?? '')],
      { detached: true, stdio: 'ignore', env: process.env }
    );
    child.unref();

    console.log(`[Self-Healing] Re-scrape lancé pour "${title}" (${typeArg}) pid=${child.pid}`);
  }

  private isIframeEmbedUrl(url: string): boolean {
    if (!url) return false;
    // Les URLs Vidzy /v/...mp4 sont des fichiers directs, pas des pages iframe.
    // Le CDN protège souvent ces fichiers par le Referer de la page embed.
    if (/\.(?:mp4|webm|mkv|m3u8)(?:[?#]|$)/i.test(url)) return false;
    return (
      url.includes('vidzy.') ||
      url.includes('luluvid') ||
      url.includes('open-otaku') ||
      url.includes('french-stream') ||
      url.includes('vidlink.pro') ||
      url.includes('vidapi') ||
      url.includes('animekai') ||
      url.includes('uqload') ||
      url.includes('youtube.com') ||
      url.includes('doodstream.com') ||
      url.includes('streamtape.com') ||
      url.includes('playmogo.com') ||
      url.includes('d000d.com') ||
      url.includes('d0000d.com') ||
      url.includes('/api/doodstream/stream') ||
      /dood\.(to|sh|so|cx|la|wf|pm)/i.test(url) ||
      url.includes('/e/') ||
      url.includes('embed')
    );
  }

  /**
   * Une page embed peut répondre 200 avec « File is no longer available ».
   * On la vérifie une fois (cache court), sans être bloqué par Cloudflare :
   * sur une erreur réseau/timeout on reste optimiste et c'est l'enrichissement
   * qui qualifiera le résultat en `weak`.
   */
  private async validateEmbedPage(url: string): Promise<boolean> {
    const cached = embedValidationCache.get(url);
    if (cached && Date.now() - cached.at < EMBED_VALIDATION_TTL) return cached.valid;

    const headers: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    };
    if (url.includes('vidzy')) headers['Referer'] = 'https://vidzy.org/';

    try {
      const response = await axios.get<string>(url, {
        timeout: VALIDATION_TIMEOUT,
        responseType: 'text',
        headers,
        maxRedirects: 5,
      });
      const valid = typeof response.data === 'string' ? !isDeadEmbedPage(response.data) : true;
      embedValidationCache.set(url, { valid, at: Date.now() });
      if (embedValidationCache.size > 500) {
        const oldest = embedValidationCache.keys().next().value;
        if (oldest) embedValidationCache.delete(oldest);
      }
      if (!valid) console.warn(`[Stream] Embed mort détecté (page 200) → ${url.slice(0, 120)}`);
      return valid;
    } catch {
      return true;
    }
  }

  private async validateUrl(url: string, referer?: string): Promise<boolean> {
    // Nos propres endpoints de proxy ne doivent jamais être GET-tés ici
    // (ça démarrerait un FFmpeg complet).
    if (url.startsWith('/api/') || url.includes('/api/doodstream/')) return true;

    if (this.isIframeEmbedUrl(url)) {
      return this.validateEmbedPage(url);
    }

    const headers: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    };
    if (referer) {
      headers['Referer'] = referer;
    } else if (url.includes('vidzy')) {
      headers['Referer'] = 'https://vidzy.org/';
    }

    try {
      // 1. Try a HEAD request first to verify video URLs quickly without downloading body
      try {
        const headResponse = await axios.head(url, {
          timeout: VALIDATION_TIMEOUT,
          headers,
          maxRedirects: 5,
        });

        if (headResponse.status >= 200 && headResponse.status < 400) {
          const contentType = String(headResponse.headers['content-type'] || '');
          if (
            contentType.includes('video/') ||
            contentType.includes('application/x-mpegurl') ||
            contentType.includes('application/vnd.apple.mpegurl') ||
            (contentType.includes('application/octet-stream') && /\.(?:mp4|webm|mkv)(?:[?#]|$)/i.test(url))
          ) {
            return true;
          }
        }

      } catch (headErr) {
        // HEAD failed, fall back to GET stream
      }

      // 2. Perform GET request with stream response to inspect headers / small body chunk
      const response = await axios.get(url, {
        timeout: VALIDATION_TIMEOUT,
        responseType: 'stream',
        headers: { ...headers, Range: 'bytes=0-0' },
        maxRedirects: 5,
      });

      if (response.status >= 400) {
        response.data.destroy();
        return false;
      }

      const contentType = String(response.headers['content-type'] || '').toLowerCase();
      if (
        contentType.includes('video/') ||
        contentType.includes('application/x-mpegurl') ||
        contentType.includes('application/vnd.apple.mpegurl') ||
        (contentType.includes('application/octet-stream') && /\.(?:mp4|webm|mkv)(?:[?#]|$)/i.test(url))
      ) {
        response.data.destroy();
        return true;
      }

      // If it is HTML, read the first 50KB to check for error indicators
      return new Promise<boolean>((resolve) => {
        let body = '';
        const stream = response.data;

        stream.on('data', (chunk: any) => {
          body += chunk.toString('utf8');
          if (body.length > 50000) {
            stream.destroy();
          }
        });

        stream.on('end', () => {
          resolve(this.checkBodyForErrors(body, url));
        });

        stream.on('error', () => {
          resolve(false);
        });
      });
    } catch {
      return false;
    }
  }

  private checkBodyForErrors(body: string, url: string): boolean {
    const text = body.toLowerCase();
    if (text.length < 200) return false;

    const notFoundIndicators = [
      'not found',
      'unavailable',
      'error loading',
      'no stream',
      'content not available',
      '404',
      'introuvable',
      'indisponible',
      'erreur',
      'non disponible',
      'aucun contenu',
      'n\'existe pas',
      'this video is not available',
      'video not found',
      'no video',
      'content unavailable',
      'stream not found',
      'sorry',
      'page not found',
      'file not found',
      'nothing found',
      'aucun résultat',
      'ne correspond',
      'page introuvable',
      'fichier introuvable',
      'contenu non trouvé',
      'film introuvable',
      'série introuvable',
      'nothing here',
      'no content',
      'empty',
      'error 404',
      'error 500',
    ];

    for (const indicator of notFoundIndicators) {
      if (text.includes(indicator)) {
        return false;
      }
    }

    if (url.includes('vidlink.pro')) {
      if (
        !text.includes('vidlink') &&
        !text.includes('player') &&
        !text.includes('video') &&
        !text.includes('iframe')
      ) {
        return false;
      }
    }

    return true;
  }
}
