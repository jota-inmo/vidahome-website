/**
 * Material para Instagram alojado en el bucket público `media`.
 *
 * Instagram descarga las fotos y los vídeos desde una URL pública. Postiz corre
 * en la red privada de la oficina, así que sus archivos (`localhost`) no le
 * sirven: se alojan aquí y el borrador de Postiz apunta a esta URL.
 *
 * Módulo puro: lo comparten la server action y la página del panel.
 */
export const INSTAGRAM_FOLDER = 'instagram';

const MB = 1024 * 1024;

// La API de publicación de Instagram solo admite JPEG en fotos (8 MB). Postiz
// exige que la URL acabe en .jpg/.jpeg/.mp4, así que MOV queda fuera.
// 50 MB en vídeo: tope por archivo de Supabase Storage si no se amplía.
const FORMATS: Record<string, { mime: string; maxBytes: number }> = {
    jpg: { mime: 'image/jpeg', maxBytes: 8 * MB },
    jpeg: { mime: 'image/jpeg', maxBytes: 8 * MB },
    mp4: { mime: 'video/mp4', maxBytes: 50 * MB },
};

const FILE_NAME = /^[a-z0-9-]+\.(jpg|jpeg|mp4)$/;

export type InstagramFileCheck =
    | { ok: true; mime: string; ext: string }
    | { ok: false; error: string };

export function checkInstagramFile(name: string, size: number): InstagramFileCheck {
    const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : '';
    const format = Object.hasOwn(FORMATS, ext) ? FORMATS[ext] : undefined;
    if (!format) {
        return { ok: false, error: 'Formato no admitido. Usa fotos JPG o vídeos MP4.' };
    }
    if (!Number.isFinite(size) || size <= 0) return { ok: false, error: 'El archivo está vacío.' };
    if (size > format.maxBytes) {
        return {
            ok: false,
            error: `Pesa ${(size / MB).toFixed(1)} MB y el máximo es ${format.maxBytes / MB} MB.`,
        };
    }
    return { ok: true, mime: format.mime, ext };
}

/** Nombre legible + sufijo único: subir dos veces el mismo archivo nunca pisa el anterior. */
export function buildInstagramPath(name: string, ext: string, uniqueId: string): string {
    const slug = name
        .replace(/\.[^.]*$/, '')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60);
    return `${INSTAGRAM_FOLDER}/${slug || 'archivo'}-${uniqueId}.${ext}`;
}

/** Solo archivos directos de `instagram/`: el bucket guarda también los vídeos de la portada. */
export function isInstagramPath(path: unknown): path is string {
    if (typeof path !== 'string') return false;
    const prefix = `${INSTAGRAM_FOLDER}/`;
    return path.startsWith(prefix) && FILE_NAME.test(path.slice(prefix.length));
}
