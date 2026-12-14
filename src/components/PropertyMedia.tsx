'use client';

import { useState } from 'react';
import { Play, ExternalLink } from 'lucide-react';
import { PropertyGallery } from '@/components/PropertyGallery';
import { youtubeThumbUrl, youtubeEmbedUrl, youtubeWatchUrl, type VideoKind } from '@/lib/youtube';

export interface PropertyMediaLabels {
    /** Nombre accesible del grupo de botones «Fotos / Vídeo / Short». */
    switchLabel: string;
    photos: string;
    videoTab: string;
    shortTab: string;
    playVideo: string;
    playShort: string;
    watchOnYoutube: string;
}

interface PropertyMediaProps {
    images: string[];
    /** Descripción del inmueble, para los nombres accesibles de la galería y del reproductor. */
    propertyLabel: string;
    videoId?: string | null;
    shortId?: string | null;
    labels: PropertyMediaLabels;
}

type Mode = 'photos' | VideoKind;

/**
 * Galería de la ficha con, debajo, un selector Fotos / Vídeo / Short. Por defecto se ven las fotos;
 * al elegir Vídeo o Short el reproductor ocupa el espacio de la galería. YouTube NO se contacta hasta
 * que el visitante pulsa play: antes solo hay una miniatura estática, y el iframe (youtube-nocookie)
 * solo existe mientras se reproduce. Sin vídeo ni Short no hay selector: solo la galería de siempre.
 */
export const PropertyMedia = ({ images, propertyLabel, videoId, shortId, labels }: PropertyMediaProps) => {
    const available: Array<{ kind: VideoKind; id: string }> = [];
    if (videoId) available.push({ kind: 'video', id: videoId });
    if (shortId) available.push({ kind: 'short', id: shortId });

    const [mode, setMode] = useState<Mode>('photos');
    const [playing, setPlaying] = useState(false);

    if (available.length === 0) {
        return <PropertyGallery images={images} propertyLabel={propertyLabel} />;
    }

    const current = available.find((v) => v.kind === mode);
    const choose = (next: Mode) => {
        setMode(next);
        setPlaying(false); // cambiar de pestaña detiene y desmonta el reproductor
    };

    const options: Array<{ mode: Mode; label: string }> = [
        { mode: 'photos', label: labels.photos },
        ...available.map((v) => ({ mode: v.kind as Mode, label: v.kind === 'short' ? labels.shortTab : labels.videoTab })),
    ];

    return (
        <>
            {current ? (
                <VideoPanel
                    key={current.kind}
                    kind={current.kind}
                    id={current.id}
                    playing={playing}
                    onPlay={() => setPlaying(true)}
                    accessibleName={`${current.kind === 'short' ? labels.playShort : labels.playVideo} — ${propertyLabel}`}
                />
            ) : (
                <PropertyGallery images={images} propertyLabel={propertyLabel} />
            )}

            <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 bg-white px-6 py-4 dark:border-slate-900 dark:bg-slate-950 md:px-12">
                <div className="flex gap-2" role="group" aria-label={labels.switchLabel}>
                    {options.map((o) => (
                        <button
                            key={o.mode}
                            type="button"
                            aria-pressed={o.mode === mode}
                            onClick={() => choose(o.mode)}
                            className={`rounded-full px-5 py-2 text-xs font-medium tracking-wide transition-colors ${
                                o.mode === mode
                                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                                    : 'border border-slate-200 text-slate-600 hover:border-slate-400 dark:border-slate-700 dark:text-slate-300'
                            }`}
                        >
                            {o.label}
                        </button>
                    ))}
                </div>
                {current && (
                    <a
                        href={youtubeWatchUrl(current.id, current.kind)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-auto inline-flex items-center gap-2 text-sm text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    >
                        {labels.watchOnYoutube} <ExternalLink size={14} aria-hidden />
                    </a>
                )}
            </div>
        </>
    );
};

interface VideoPanelProps {
    kind: VideoKind;
    id: string;
    playing: boolean;
    onPlay: () => void;
    accessibleName: string;
}

/** Ocupa el mismo espacio que la galería (80vh, fondo negro). El Short (vertical) se ajusta a la altura. */
const VideoPanel = ({ kind, id, playing, onPlay, accessibleName }: VideoPanelProps) => {
    const isShort = kind === 'short';
    // Proporción exacta (16:9 o 9:16) que nunca desborda el panel de 80vh ni el ancho de la pantalla.
    const frame = isShort
        ? 'aspect-[9/16] h-[min(100%,calc(100vw*16/9))]'
        : 'aspect-video w-[min(100%,calc(80vh*16/9))]';

    return (
        <div className="relative flex h-[80vh] w-full items-center justify-center overflow-hidden bg-black">
            {playing ? (
                <iframe
                    src={youtubeEmbedUrl(id)}
                    title={accessibleName}
                    className={frame}
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                />
            ) : (
                <button
                    type="button"
                    onClick={onPlay}
                    aria-label={accessibleName}
                    className={`group relative overflow-hidden bg-black ${frame}`}
                >
                    {/* Imagen estática de YouTube: no carga el reproductor. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={youtubeThumbUrl(id)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    <span className="absolute inset-0 bg-black/20 transition-colors group-hover:bg-black/30" aria-hidden />
                    <span
                        className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-lg transition-transform group-hover:scale-105"
                        aria-hidden
                    >
                        <Play size={28} className="ml-1 fill-current" />
                    </span>
                </button>
            )}
        </div>
    );
};
