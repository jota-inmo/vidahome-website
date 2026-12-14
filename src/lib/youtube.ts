/**
 * Enlaces de YouTube de una ficha: un vídeo HORIZONTAL y/o un Short VERTICAL, que el agente
 * pega en el CRM (se guardan en `property_metadata.pub_overrides.video_url` / `short_url`).
 *
 * `extractYouTubeId` es COPIA de la del CRM (`src/lib/youtubeVideo.ts` de vidahome-encargo) y de
 * la web de agencia (`okevis-agency-web`, `src/lib/agency/youtube.ts`): mantener las tres en sync.
 * Se valida el HOST: el patrón dentro de otra web no vale.
 */

const YT_ID = /^[A-Za-z0-9_-]{11}$/;
const YT_HOSTS = new Set(['youtube.com', 'youtube-nocookie.com']);
const YT_ID_PATHS = new Set(['embed', 'shorts', 'live', 'v']);

/** ID de 11 caracteres de un enlace de YouTube, o null si no es un enlace de YouTube válido. */
export function extractYouTubeId(url: unknown): string | null {
    if (typeof url !== 'string') return null;
    const text = url.trim();
    if (!text || text.length > 300) return null;
    if (YT_ID.test(text)) return null;
    let u: URL;
    try { u = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`); } catch { return null; }
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
    const parts = u.pathname.split('/').filter(Boolean);
    let id: string | undefined;
    if (host === 'youtu.be') id = parts[0];
    else if (YT_HOSTS.has(host)) {
        if (parts[0] === 'watch') id = u.searchParams.get('v') ?? undefined;
        else if (YT_ID_PATHS.has(parts[0])) id = parts[1];
    }
    return id && YT_ID.test(id) ? id : null;
}

export type VideoKind = 'video' | 'short';

/** Miniatura estática (no carga el reproductor hasta que el visitante pulsa). */
export const youtubeThumbUrl = (id: string): string => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

/** Reproductor sin cookies de YouTube hasta que el visitante pulsa Play. */
export const youtubeEmbedUrl = (id: string): string =>
    `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;

/** Enlace para abrir en YouTube (en el móvil abre la app). */
export const youtubeWatchUrl = (id: string, kind: VideoKind): string =>
    kind === 'short' ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`;

/** Lee los dos enlaces de `pub_overrides` y devuelve solo los IDs válidos. */
export function readVideoIds(pubOverrides: unknown): { videoId: string | null; shortId: string | null } {
    const ovr = (pubOverrides && typeof pubOverrides === 'object' ? pubOverrides : {}) as Record<string, unknown>;
    return { videoId: extractYouTubeId(ovr.video_url), shortId: extractYouTubeId(ovr.short_url) };
}
