import { spawnSync } from 'child_process';
import { existsSync } from 'fs';

let cachedFfmpegBinary: string | null = null;

/**
 * Localise le binaire FFmpeg. Privilégie `FFMPEG_PATH`, puis le binaire système
 * (lié au TLS système : le binaire statique 7.0.2 de `ffmpeg-static` peut
 * segfault sur certaines playlists HTTPS), avec repli sur `ffmpeg-static`.
 */
export function resolveFfmpegBinary(): string {
  if (cachedFfmpegBinary) return cachedFfmpegBinary;

  const explicit = process.env.FFMPEG_PATH?.trim();
  if (explicit && existsSync(explicit)) {
    cachedFfmpegBinary = explicit;
    return cachedFfmpegBinary;
  }

  try {
    const probe = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore', timeout: 2000 });
    if (probe.status === 0) {
      cachedFfmpegBinary = 'ffmpeg';
      return cachedFfmpegBinary;
    }
  } catch {
    /* binaire système absent */
  }

  try {
    // ffmpeg-static n'expose pas de typages : require pour éviter le TS7016.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const staticPath = require('ffmpeg-static') as string | null;
    if (staticPath && existsSync(staticPath)) {
      cachedFfmpegBinary = staticPath;
      return cachedFfmpegBinary;
    }
  } catch {
    /* module absent */
  }

  cachedFfmpegBinary = explicit || 'ffmpeg';
  return cachedFfmpegBinary;
}
