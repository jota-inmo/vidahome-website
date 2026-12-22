'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, Check, Copy, Loader2, Trash2, Upload } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { supabase } from '@/lib/supabase';
import { checkInstagramFile } from '@/lib/instagramMedia';
import {
    InstagramMediaItem,
    createInstagramUploadAction,
    deleteInstagramMediaAction,
    listInstagramMediaAction,
} from '@/app/actions/instagram-media';

const formatSize = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

async function uploadFile(file: File): Promise<string | null> {
    const check = checkInstagramFile(file.name, file.size);
    if (!check.ok) return check.error;

    const ticket = await createInstagramUploadAction(file.name, file.size);
    if (!ticket.success) return ticket.error;

    // El tipo se fija por la extensión validada: Windows a veces lo deja vacío
    // e Instagram rechaza lo que no se sirve como image/jpeg o video/mp4.
    const body = new File([file], file.name, { type: check.mime });
    const { error } = await supabase.storage
        .from('media')
        .uploadToSignedUrl(ticket.path, ticket.token, body, {
            contentType: check.mime,
            cacheControl: '31536000',
        });
    return error ? error.message : null;
}

export default function AdminInstagramPage() {
    const [items, setItems] = useState<InstagramMediaItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [progress, setProgress] = useState<string | null>(null);
    const [copied, setCopied] = useState<string | null>(null);
    const [confirming, setConfirming] = useState<string | null>(null);
    const [deleting, setDeleting] = useState(false);

    const load = useCallback(async () => {
        try {
            const res = await listInstagramMediaAction();
            if (res.success) {
                setItems(res.items);
                setLoadError(null);
            } else {
                setLoadError(res.error);
            }
        } catch {
            setLoadError('No se pudo cargar el material.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = '';
        if (!files.length) return;

        let uploaded = 0;
        // De uno en uno: conserva el orden del carrusel y no satura la conexión.
        for (const [i, file] of files.entries()) {
            setProgress(`Subiendo ${i + 1} de ${files.length}…`);
            let error: string | null;
            try {
                error = await uploadFile(file);
            } catch {
                error = 'Se ha cortado la subida. Inténtalo de nuevo.';
            }
            if (error) toast.error(`${file.name}: ${error}`);
            else uploaded++;
        }
        if (uploaded) {
            toast.success(uploaded === 1 ? 'Archivo subido' : `${uploaded} archivos subidos`);
            await load();
        }
        setProgress(null);
    };

    const handleCopy = async (item: InstagramMediaItem) => {
        try {
            await navigator.clipboard.writeText(item.url);
            setCopied(item.path);
        } catch {
            toast.error('No se pudo copiar. Abre el archivo y copia la dirección del navegador.');
        }
    };

    const handleDelete = async (path: string) => {
        setDeleting(true);
        try {
            const res = await deleteInstagramMediaAction(path);
            if (res.success) {
                setItems((prev) => prev.filter((item) => item.path !== path));
                toast.success('Archivo borrado');
            } else {
                toast.error(res.error);
            }
        } catch {
            toast.error('No se pudo borrar el archivo.');
        }
        setConfirming(null);
        setDeleting(false);
    };

    return (
        <div className="min-h-screen bg-slate-50 pt-12 pb-20 px-6 not-italic">
            <div className="max-w-6xl mx-auto">
                <Link href="/admin" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 mb-6">
                    <ArrowLeft size={16} /> Panel
                </Link>

                <header className="flex flex-wrap items-end justify-between gap-6 border-b border-slate-200 pb-6 mb-8">
                    <div className="max-w-2xl">
                        <h1 className="font-serif text-4xl text-slate-900">Material para Instagram</h1>
                        <p className="mt-2 text-slate-600">
                            Sube las fotos y los vídeos, y copia su enlace para usarlo en Postiz.
                            Fotos JPG de hasta 8 MB y vídeos MP4 de hasta 50 MB.
                        </p>
                        <p className="mt-2 text-sm text-amber-800">
                            Cualquiera que tenga el enlace puede ver el archivo. Sube solo material listo para publicar.
                        </p>
                    </div>
                    <label
                        className={`inline-flex items-center gap-2 px-6 py-3 rounded-sm text-sm font-bold text-white focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-teal-600 ${progress ? 'bg-slate-400' : 'bg-teal-700 hover:bg-teal-800 cursor-pointer'}`}
                    >
                        {progress ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                        <span aria-live="polite">{progress ?? 'Subir archivos'}</span>
                        <input
                            type="file"
                            multiple
                            accept=".jpg,.jpeg,.mp4"
                            disabled={!!progress}
                            onChange={handleFiles}
                            className="sr-only"
                        />
                    </label>
                </header>

                {loading ? (
                    <div className="flex h-60 items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
                    </div>
                ) : loadError ? (
                    <div role="alert" className="text-center py-20 text-slate-600">
                        <p>{loadError}</p>
                        <button onClick={() => void load()} className="mt-4 text-sm font-bold text-teal-700 underline">
                            Reintentar
                        </button>
                    </div>
                ) : items.length === 0 ? (
                    <p className="text-center py-20 text-slate-500">Todavía no hay material subido.</p>
                ) : (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {items.map((item) => (
                            <li key={item.path} className="bg-white border border-slate-200 rounded-sm overflow-hidden flex flex-col">
                                {item.isVideo ? (
                                    <video src={item.url} controls preload="metadata" className="w-full aspect-[4/5] object-contain bg-slate-900" />
                                ) : (
                                    // eslint-disable-next-line @next/next/no-img-element -- se enseña el archivo exacto que verá Instagram
                                    <img src={item.url} alt={item.name} loading="lazy" className="w-full aspect-[4/5] object-contain bg-slate-100" />
                                )}
                                <div className="p-4 flex flex-col gap-3 flex-1">
                                    <a href={item.url} target="_blank" rel="noopener noreferrer" title={item.name} className="text-sm text-slate-800 truncate hover:underline">
                                        {item.name}
                                    </a>
                                    <p className="text-xs text-slate-500">
                                        {formatSize(item.size)}
                                        {item.createdAt && ` · ${new Date(item.createdAt).toLocaleDateString('es-ES')}`}
                                    </p>
                                    {confirming === item.path ? (
                                        <div className="mt-auto">
                                            <p className="text-xs text-slate-700 mb-2">
                                                Si un borrador de Postiz usa este archivo, no se podrá publicar. ¿Borrarlo?
                                            </p>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => handleDelete(item.path)}
                                                    disabled={deleting}
                                                    className="flex-1 bg-red-700 text-white text-sm py-2 rounded-sm disabled:opacity-50"
                                                >
                                                    Borrar
                                                </button>
                                                <button
                                                    onClick={() => setConfirming(null)}
                                                    disabled={deleting}
                                                    className="flex-1 border border-slate-300 text-slate-700 text-sm py-2 rounded-sm"
                                                >
                                                    Cancelar
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="mt-auto flex gap-2">
                                            <button
                                                onClick={() => handleCopy(item)}
                                                className="flex-1 inline-flex items-center justify-center gap-2 border border-slate-300 text-slate-800 text-sm py-2 rounded-sm hover:bg-slate-50"
                                            >
                                                {copied === item.path ? <><Check size={14} /> Copiado</> : <><Copy size={14} /> Copiar enlace</>}
                                            </button>
                                            <button
                                                onClick={() => setConfirming(item.path)}
                                                disabled={deleting}
                                                aria-label={`Borrar ${item.name}`}
                                                className="px-3 text-slate-500 hover:text-red-700"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
