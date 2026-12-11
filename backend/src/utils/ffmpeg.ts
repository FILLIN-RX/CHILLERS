import { spawnSync } from 'child_process';
import { existsSync } from 'fs';

let cachedFfmpegBinary: string | null = null;
let cachedCandidates: string[] | null = null;

function probeBinary(bin: string): boolean {
  try {
    const probe = spawnSync(bin, ['-version'], { stdio: 'ignore', timeout: 5000 });
    return probe.status === 0;
  } catch {
    return false;
  }
}

function staticFfmpegBinary(): string | null {
  try {
    // ffmpeg-static n'expose pas de typages : require pour éviter le TS7016.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const staticPath = require('ffmpeg-static') as string | null;
    return staticPath && existsSync(staticPath) ? staticPath : null;
  } catch {
    return null;
  }
}

/**
 * Binaires ffmpeg à essayer, du plus fiable au moins fiable.
 *
 * - `FFMPEG_PATH` explicite (s'il existe) ;
 * - le binaire système, lié au TLS/NSS de l'image : c'est le seul fiable ;
 * - `ffmpeg-static` en dernier recours : ce build statique 7.0.2 (johnvansickle)
 *   segfault dès qu'il ouvre un flux réseau sur les images récentes
 *   (reproduit en conteneur Debian 13 et Ubuntu 22.04). Il ne sert qu'aux
 *   environnements sans ffmpeg système, et le code appelant peut basculer
 *   vers le binaire suivant si le premier meurt en SIGSEGV.
 */
export function getFfmpegCandidates(): string[] {
  if (cachedCandidates) return cachedCandidates;

  const candidates: string[] = [];
  const seen = new Set<string>();
  const push = (bin?: string | null) => {
    if (bin && !seen.has(bin)) {
      seen.add(bin);
      candidates.push(bin);
    }
  };

  const explicit = process.env.FFMPEG_PATH?.trim();
  if (explicit && existsSync(explicit)) push(explicit);
  if (probeBinary('ffmpeg')) push('ffmpeg');
  push(staticFfmpegBinary());

  if (candidates.length === 0) push(explicit || 'ffmpeg');
  cachedCandidates = candidates;
  return cachedCandidates;
}

/**
 * Localise le binaire FFmpeg. Privilégie `FFMPEG_PATH`, puis le binaire système
 * (lié au TLS système : le binaire statique 7.0.2 de `ffmpeg-static` peut
 * segfault sur certaines playlists HTTPS), avec repli sur `ffmpeg-static`.
 */
export function resolveFfmpegBinary(): string {
  if (cachedFfmpegBinary) return cachedFfmpegBinary;

  const [primary] = getFfmpegCandidates();
  cachedFfmpegBinary = primary;
  console.log(`[ffmpeg] binaire sélectionné: ${primary}`);
  return cachedFfmpegBinary;
}
