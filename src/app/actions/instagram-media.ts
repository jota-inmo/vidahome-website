'use server';

import { requireAdmin } from '@/lib/auth';
import {
    INSTAGRAM_FOLDER,
    buildInstagramPath,
    checkInstagramFile,
    isInstagramPath,
} from '@/lib/instagramMedia';

const BUCKET = 'media';
const LIST_LIMIT = 100;

export interface InstagramMediaItem {
    path: string;
    name: string;
    url: string;
    isVideo: boolean;
    size: number;
    createdAt: string | null;
}

type Failure = { success: false; error: string };

/**
 * Autoriza UNA subida directa del navegador a Storage. El archivo no pasa por
 * el servidor: una server action no admite más de 4 MB (`bodySizeLimit`).
 */
export async function createInstagramUploadAction(
    name: string,
    size: number,
): Promise<{ success: true; path: string; token: string; url: string } | Failure> {
    if (!(await requireAdmin())) return { success: false, error: 'No autorizado' };

    const check = checkInstagramFile(String(name), Number(size));
    if (!check.ok) return { success: false, error: check.error };

    const { supabaseAdmin } = await import('@/lib/supabase-admin');
    const bucket = supabaseAdmin.storage.from(BUCKET);
    const path = buildInstagramPath(String(name), check.ext, crypto.randomUUID());
    const { data, error } = await bucket.createSignedUploadUrl(path);
    if (error) {
        console.error('[Instagram media] createSignedUploadUrl:', error);
        return { success: false, error: 'No se pudo preparar la subida.' };
    }
    return { success: true, path, token: data.token, url: bucket.getPublicUrl(path).data.publicUrl };
}

export async function listInstagramMediaAction(): Promise<
    { success: true; items: InstagramMediaItem[] } | Failure
> {
    if (!(await requireAdmin())) return { success: false, error: 'No autorizado' };

    const { supabaseAdmin } = await import('@/lib/supabase-admin');
    const bucket = supabaseAdmin.storage.from(BUCKET);
    const { data, error } = await bucket.list(INSTAGRAM_FOLDER, {
        limit: LIST_LIMIT,
        sortBy: { column: 'created_at', order: 'desc' },
    });
    if (error) {
        console.error('[Instagram media] list:', error);
        return { success: false, error: 'No se pudo cargar el material.' };
    }

    const items = data
        .map((file) => ({ file, path: `${INSTAGRAM_FOLDER}/${file.name}` }))
        .filter(({ path }) => isInstagramPath(path))
        .map(({ file, path }) => ({
            path,
            name: file.name,
            url: bucket.getPublicUrl(path).data.publicUrl,
            isVideo: file.name.endsWith('.mp4'),
            size: Number(file.metadata?.size ?? 0),
            createdAt: file.created_at ?? null,
        }));
    return { success: true, items };
}

export async function deleteInstagramMediaAction(path: string): Promise<{ success: true } | Failure> {
    if (!(await requireAdmin())) return { success: false, error: 'No autorizado' };
    if (!isInstagramPath(path)) return { success: false, error: 'Archivo no válido.' };

    const { supabaseAdmin } = await import('@/lib/supabase-admin');
    const { data, error } = await supabaseAdmin.storage.from(BUCKET).remove([path]);
    if (error || !data?.length) {
        console.error('[Instagram media] remove:', error ?? 'no encontrado');
        return { success: false, error: 'No se pudo borrar el archivo.' };
    }
    return { success: true };
}
