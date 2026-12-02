/**
 * Sources « yasirtv » — kooorah et yallapro.
 *
 * Les deux sites convergent vers le même player (`*.yasirtv.com/playerv5.php`)
 * qui sert du HLS swarmcloud P2P. Ce player n'est pas rejouable depuis notre
 * serveur (segments échangés en WebRTC entre navigateurs) : on expose donc le
 * player en iframe, exactement comme le font les sites d'origine.
 *
 * - kooorah : le programme du jour est publié en clair dans un fichier texte.
 * - yallapro : les articles WordPress listent les canaux, dont l'iframe player.
 */
import crypto from 'crypto';
import axios from 'axios';
import { LRUCache } from 'lru-cache';
import { extractDirectStream } from './utils/stream-extractor';
import type { ResolvedSportsStream, SportsMatch, SportsServer } from './sports.types';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const KOOORAH_SCHEDULE = process.env.KOOORAH_SCHEDULE_URL || 'https://schedule.koora-tv.click/kooratv.txt';

/**
 * Domaines de fallback pour yallapro (sites de streaming sportif qui changent souvent de domaine).
 * L'ordre définit la priorité : le premier accessible est utilisé.
 */
const YALLAPRO_FALLBACK_DOMAINS = [
  'https://to.yallapro.cfd',       // Domaine actuel (peut être mort)
  'https://yalla-shoot.io',         // Alternative populaire
  'https://www.yallapro.com',       // Alternative .com
  'https://yallapro.live',          // Alternative .live
  'https://yalla-shoot.com',        // Alternative populaire
];

let cachedWorkingDomain: string | null = null;
let lastDomainCheck = 0;
let domainProbeInFlight: Promise<string | null> | null = null;
const DOMAIN_CHECK_TTL = 10 * 60_000; // Re-vérifier toutes les 10 minutes
const DOMAIN_FAIL_TTL = 2 * 60_000;   // Répit de 2 min si tous les domaines sont injoignables

const MATCH_CACHE = new LRUCache<string, SportsMatch[]>({ max: 10, ttl: 60_000 });
const LAST_GOOD_MATCHES = new Map<string, { ts: number; data: SportsMatch[] }>();
const LAST_GOOD_TTL_MS = 5 * 60_000;
const STREAM_CACHE = new LRUCache<string, ResolvedSportsStream>({ max: 60, ttl: 5 * 60_000 });

/** Équivalent ES2020 de Promise.any : résout dès qu'une promesse réussit. */
function firstFulfilled<T>(promises: Promise<T>[]): Promise<T> {
  return new Promise((resolve, reject) => {
    if (promises.length === 0) {
      reject(new Error('No domains to probe'));
      return;
    }
    let pending = promises.length;
    let lastError: unknown;
    for (const p of promises) {
      p.then(resolve).catch((err) => {
        lastError = err;
        pending -= 1;
        if (pending === 0) reject(lastError ?? new Error('All probes failed'));
      });
    }
  });
}

/**
 * Trouve le premier domaine yallapro accessible (sondes parallèles, cache négatif).
 */
async function getYallaproWorkingDomain(): Promise<string | null> {
  const configured = process.env.YALLAPRO_WP_URL?.replace(/\/+$/, '');
  if (configured) return configured;

  const now = Date.now();
  if (cachedWorkingDomain && now - lastDomainCheck < DOMAIN_CHECK_TTL) {
    return cachedWorkingDomain;
  }
  if (!cachedWorkingDomain && lastDomainCheck > 0 && now - lastDomainCheck < DOMAIN_FAIL_TTL) {
    return null;
  }

  if (domainProbeInFlight) return domainProbeInFlight;

  domainProbeInFlight = (async (): Promise<string | null> => {
    try {
      const winner = await firstFulfilled(
        YALLAPRO_FALLBACK_DOMAINS.map(async (domain) => {
          await axios.head(domain, {
            timeout: 3000,
            headers: { 'User-Agent': USER_AGENT },
          });
          return domain;
        }),
      );
      console.log(`[yallapro] ✓ Domaine actif trouvé: ${winner}`);
      cachedWorkingDomain = winner;
      lastDomainCheck = Date.now();
      return winner;
    } catch {
      console.warn('[yallapro] ❌ Aucun domaine yallapro accessible');
      cachedWorkingDomain = null;
      lastDomainCheck = Date.now();
      return null;
    } finally {
      domainProbeInFlight = null;
    }
  })();

  return domainProbeInFlight;
}

async function fetchText(url: string, referer?: string, timeout = 12_000): Promise<string> {
  const { data } = await axios.get<string>(url, {
    timeout,
    responseType: 'text',
    transformResponse: [(d) => d],
    maxRedirects: 5,
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      ...(referer ? { Referer: referer } : {}),
    },
  });
  return typeof data === 'string' ? data : String(data);
}

/** Extrait le premier src d'iframe d'une page (les players sont toujours des iframes). */
export function extractIframe(html: string, base = 'https://placeholder.invalid'): string | null {
  const match = html.match(/<iframe[^>]+src\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
  const src = match?.[1] || match?.[2] || match?.[3];
  if (!src) return null;
  try {
    return new URL(src, base).toString();
  } catch {
    return null;
  }
}

const shortHash = (value: string) => crypto.createHash('sha1').update(value).digest('hex').slice(0, 12);

/** Hôtes de pubs/popunders : les pages de canaux kooorah les ont en premier iframe. */
const AD_HOST_PATTERNS = [
  /\.dynmeadow\.net$/i,
  /\.blurbsoutpry\.com$/i,
  /\.ndcertainlywhen\.com$/i,
  /\.budgetezy\.org$/i,
  /\.czernik\.org$/i,
  /\.histats\.com$/i,
  /\.t\.dtscout\.com$/i,
];

function isAdHost(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (AD_HOST_PATTERNS.some((re) => re.test(parsed.hostname))) return true;
    // Iframes locales de remplissage (caches anti-adblock), pas le player.
    return /\/(glk|afurl|go|ads?)\.php$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

/** Tous les src d'iframe de la page (les players sont toujours des iframes). */
export function extractIframes(html: string, base = 'https://placeholder.invalid'): string[] {
  const out: string[] = [];
  const re = /<iframe[^>]+src\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi;
  for (const match of html.matchAll(re)) {
    const src = match[1] || match[2] || match[3];
    if (!src) continue;
    try {
      out.push(new URL(src, base).toString());
    } catch {}
  }
  return out;
}

/**
 * Certaines pages albaplayer n'embarquent pas d'iframe mais configurent un
 * lecteur HTML5 (Clappr / Video.js) avec une URL m3u8 directe. On la récupère
 * pour la jouer en HLS via notre relay, plutôt que d'abandonner la chaîne.
 */
export function extractM3u8(html: string, base = 'https://placeholder.invalid'): string | null {
  const match = html.match(/https?:\/\/[^\s"'<>\\)]+?\.m3u8(?:\?[^\s"'<>\\)]*)?/i) || html.match(/["']([^"']+\.m3u8[^"']*)["']/i);
  const src = match?.[1] || match?.[0];
  if (!src) return null;
  try {
    return new URL(src, base).toString();
  } catch {
    return null;
  }
}

/* ───────────────────────────── kooorah ───────────────────────────── */

const KOOORAH_LINE = /^(\d{1,2}:\d{2})\s+(.+?)\s+vs\.?\s+(.+?)\s*\|\s*(https?:\/\/\S+)\s*$/;
const KOOORAH_DATE = /Events\s*-\s*(\d{2})\.(\d{2})\.(\d{4})/i;
const ISO3 = /\s+[A-Z]{3}$/;

/** Programme du jour publié par kooorah, parsé depuis le fichier texte. */
export async function getKooorahMatches(): Promise<SportsMatch[]> {
  const cached = MATCH_CACHE.get('kooorah');
  if (cached) return cached;

  try {
    const text = await fetchText(KOOORAH_SCHEDULE, 'https://www.livekora.vip/');

    const dateMatch = text.match(KOOORAH_DATE);
    let dayStart: number | undefined;
    if (dateMatch) {
      // L'entête annonce le fuseau du programme (« GMT +3 »).
      const tz = text.match(/GMT\s*([+-]\d{1,2})/i);
      const offsetHours = tz ? parseInt(tz[1], 10) : 3;
      const iso = `${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}T00:00:00${offsetHours >= 0 ? '+' : '-'}${String(Math.abs(offsetHours)).padStart(2, '0')}:00`;
      const parsed = Date.parse(iso);
      if (!Number.isNaN(parsed)) dayStart = Math.floor(parsed / 1000);
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const matches: SportsMatch[] = [];

    for (const line of text.split(/\r?\n/)) {
      const parsedLine = line.trim().match(KOOORAH_LINE);
      if (!parsedLine) continue;

      const [, time, rawHome, rawAway, streamUrl] = parsedLine;
      const [h, m] = time.split(':').map((n) => parseInt(n, 10));
      const startTs = dayStart !== undefined ? dayStart + h * 3600 + m * 60 : undefined;

      matches.push({
        // Plusieurs affiches partagent la même chaîne (même `streamUrl`) : un
        // identifiant dérivé du seul lien les confondrait — registre des
        // chaînes, cache de flux et candidats d'un match se mélangeraient. La
        // clé inclut donc la rencontre ; `sourceId` reste le lien à résoudre.
        id: `kooorah:${shortHash(`${startTs ?? ''}|${rawHome}|${rawAway}|${streamUrl}`)}`,
        sourceId: streamUrl,
        source: 'kooorah',
        // Le site n'expose pas de statut : on se base sur l'heure de coupure
        // annoncée (le flux est annoncé en ligne 30 min avant).
        status: startTs !== undefined && startTs <= nowSec && startTs + 3 * 3600 > nowSec ? 'live' : 'upcoming',
        home: rawHome.replace(ISO3, '').trim(),
        away: rawAway.replace(ISO3, '').trim(),
        startTs,
      });
    }

    if (matches.length > 0) {
      MATCH_CACHE.set('kooorah', matches);
      LAST_GOOD_MATCHES.set('kooorah', { ts: Date.now(), data: matches });
    }
    return matches;
  } catch (err: any) {
    console.warn('[kooorah] programme indisponible:', err?.message);
    const fallback = LAST_GOOD_MATCHES.get('kooorah');
    if (fallback && Date.now() - fallback.ts < LAST_GOOD_TTL_MS) return fallback.data;
    return [];
  }
}

/** Remonte la chaîne kooorah → relais player pour obtenir l'iframe finale ou HLS. */
export async function resolveKooorahStream(sourceId: string, force = false): Promise<ResolvedSportsStream | null> {
  const key = shortHash(sourceId);
  if (!force) {
    const cached = STREAM_CACHE.get(key);
    if (cached) return cached;
  }

  try {
    const page = await fetchText(sourceId, 'https://www.livekora.vip/');
    const candidates = extractIframes(page, sourceId).filter((url) => !isAdHost(url));
    const iframe = candidates[0] ?? null;

    // Page réduite à des pubs (yshoot ne sert plus le player) : sans iframe de
    // player ni HLS embarqué, on échoue vite au lieu de renvoyer une pub que la
    // sonde mettrait du temps à rejeter.
    if (!iframe && !extractM3u8(page, sourceId)) {
      console.warn('[kooorah] page sans player (pubs uniquement):', sourceId.slice(0, 80));
      return null;
    }

    // Extraction HLS parallèle sur jusqu'à 3 iframes non-pub : si le premier
    // player est mort ou bloqué, le suivant peut livrer un HLS valide.
    if (candidates.length > 0) {
      const hlsServers: SportsServer[] = [];
      const iframeServers: SportsServer[] = [];
      const seenUrls = new Set<string>();
      const settled = await Promise.allSettled(
        candidates.slice(0, 3).map(async (candUrl, idx) => {
          const extracted = await extractDirectStream(candUrl, sourceId).catch(() => null);
          return { candUrl, idx, extracted };
        }),
      );
      for (const res of settled) {
        if (res.status !== 'fulfilled') continue;
        const { candUrl, idx, extracted } = res.value;
        if (extracted?.m3u8Url && !seenUrls.has(extracted.m3u8Url)) {
          seenUrls.add(extracted.m3u8Url);
          hlsServers.push({
            name: idx === 0 ? 'HLS' : `HLS ${idx + 1}`,
            url: extracted.m3u8Url,
            type: 'hls',
            referer: extracted.referer || candUrl,
          });
        }
        if (!seenUrls.has(candUrl)) {
          seenUrls.add(candUrl);
          iframeServers.push({
            name: idx === 0 ? 'Miroir' : `Miroir ${idx + 1}`,
            url: candUrl,
            type: 'iframe',
            referer: sourceId,
          });
        }
      }
      if (hlsServers.length > 0) {
        console.log(`[Kooorah] ✓ ${hlsServers.length} flux HLS direct(s) extrait(s)`);
        const servers = [...hlsServers, ...iframeServers];
        const resolved: ResolvedSportsStream = {
          url: hlsServers[0].url,
          type: 'hls',
          servers,
        };
        STREAM_CACHE.set(key, resolved);
        return resolved;
      }
    }

    const m3u8 = iframe ? null : extractM3u8(page, sourceId);
    const primaryUrl = iframe || m3u8;
    if (!primaryUrl) return null;

    const resolved: ResolvedSportsStream = {
      url: primaryUrl,
      type: iframe ? 'iframe' : 'hls',
      servers: [
        iframe
          ? { name: 'Player', url: primaryUrl, type: 'iframe', referer: sourceId }
          : { name: 'HLS', url: primaryUrl, type: 'hls', referer: sourceId },
      ],
    };
    STREAM_CACHE.set(key, resolved);
    return resolved;
  } catch (err: any) {
    console.warn('[kooorah] flux indisponible:', err?.message);
    return null;
  }
}

/* ───────────────────────────── yallapro ──────────────────────────── */

export function parseTeamsFromTitle(rawTitle: string): { home: string; away: string } {
  const cleaned = rawTitle
    .replace(/<[^>]+>/g, ' ')
    .replace(/&ndash;|&mdash;/gi, '-')
    .replace(/&amp;/gi, '&')
    .replace(/&[^;]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const match = cleaned.match(/^(.+?)\s+(?:vs\.?|v\.?|-|ضد|x)\s+(.+)$/i);
  if (!match) return { home: cleaned, away: '' };
  const stripTrailingNoise = (s: string) =>
    s
      .replace(/\s*\([^)]*\)\s*$/g, '')
      .replace(/\s*(?:live|direct|hd|streaming|match).*$/i, '')
      .trim();
  return {
    home: stripTrailingNoise(match[1]),
    away: stripTrailingNoise(match[2]),
  };
}

/** Canaux publiés par yallapro, listés via l'API REST WordPress. */
export async function getYallaproMatches(): Promise<SportsMatch[]> {
  const cached = MATCH_CACHE.get('yallapro');
  if (cached) return cached;

  try {
    const domain = await getYallaproWorkingDomain();
    if (!domain) {
      const fallback = LAST_GOOD_MATCHES.get('yallapro');
      if (fallback && Date.now() - fallback.ts < LAST_GOOD_TTL_MS) return fallback.data;
      return [];
    }

    const raw = await axios.get<any[]>(`${domain}/wp-json/wp/v2/posts`, {
      timeout: 12_000,
      params: { per_page: 20, _fields: 'id,link,title,content' },
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    });
    const posts = Array.isArray(raw.data) ? raw.data : [];

    const matches: SportsMatch[] = [];
    for (const post of posts) {
      const rawTitle = String(post?.title?.rendered || '').trim();
      if (!rawTitle) continue;

      const content = String(post?.content?.rendered || '');
      const playerPage = extractIframe(content, `${domain}/`);
      if (!playerPage) continue;

      const { home, away } = parseTeamsFromTitle(rawTitle);
      if (!home) continue;

      matches.push({
        id: `yallapro:${post.id}`,
        sourceId: String(playerPage),
        source: 'yallapro',
        status: 'live',
        home,
        away,
        startTs: Math.floor(Date.now() / 1000),
      });
    }

    if (matches.length > 0) {
      MATCH_CACHE.set('yallapro', matches);
      LAST_GOOD_MATCHES.set('yallapro', { ts: Date.now(), data: matches });
    }
    console.log(`[yallapro] ✓ ${matches.length} match(s) récupéré(s) depuis ${domain}`);
    return matches;
  } catch (err: any) {
    console.warn('[yallapro] canaux indisponibles:', err?.code || err?.message);
    const fallback = LAST_GOOD_MATCHES.get('yallapro');
    if (fallback && Date.now() - fallback.ts < LAST_GOOD_TTL_MS) return fallback.data;
    return [];
  }
}

/** Remonte la chaîne yallapro → albaplayer → yasirtv (avec extraction HLS). */
export async function resolveYallaproStream(sourceId: string, force = false): Promise<ResolvedSportsStream | null> {
  if (!force) {
    const cached = STREAM_CACHE.get(sourceId);
    if (cached) return cached;
  }

  try {
    const domain = await getYallaproWorkingDomain();
    if (!domain) {
      console.warn('[yallapro] Impossible de résoudre le flux : aucun domaine accessible');
      return null;
    }

    const withServ = (n: number) => `${sourceId}${sourceId.includes('?') ? '&' : '?'}serv=${n}`;

    const settled = await Promise.allSettled(
      [1, 2, 3].map(async (n): Promise<SportsServer[]> => {
        const servUrl = withServ(n);
        const page = await fetchText(servUrl, `${domain}/`, 8_000);
        const out: SportsServer[] = [];
        const iframe = extractIframe(page, `${domain}/`);
        if (iframe && !isAdHost(iframe)) {
          const extracted = await extractDirectStream(iframe, servUrl).catch(() => null);
          if (extracted?.m3u8Url) {
            out.push({
              name: `Miroir ${n} (HLS)`,
              url: extracted.m3u8Url,
              type: 'hls',
              referer: extracted.referer || iframe,
            });
          }
          out.push({ name: `Miroir ${n}`, url: iframe, type: 'iframe', referer: servUrl });
          return out;
        }
        const m3u8 = extractM3u8(page, servUrl);
        if (m3u8) {
          out.push({ name: `Miroir ${n} (HLS)`, url: m3u8, type: 'hls', referer: servUrl });
        }
        return out;
      }),
    );

    const unique = new Map<string, SportsServer>();
    for (const res of settled) {
      if (res.status !== 'fulfilled') continue;
      for (const server of res.value) {
        if (server?.url && !unique.has(server.url)) unique.set(server.url, server);
      }
    }
    const allServers = Array.from(unique.values());
    if (allServers.length === 0) return null;

    const servers = [
      ...allServers.filter((s) => s.type === 'hls'),
      ...allServers.filter((s) => s.type !== 'hls'),
    ];
    const primary = servers[0];
    const resolved: ResolvedSportsStream = { url: primary.url, type: primary.type ?? 'iframe', servers };
    STREAM_CACHE.set(sourceId, resolved);
    console.log(`[yallapro] ✓ Flux résolu : ${servers.length} serveur(s), type=${primary.type}`);
    return resolved;
  } catch (err: any) {
    console.warn('[yallapro] flux indisponible:', err?.code || err?.message);
    return null;
  }
}
