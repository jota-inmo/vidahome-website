'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperType } from 'swiper';
import { Navigation, Pagination, Autoplay, Keyboard, Zoom } from 'swiper/modules';
import Image from 'next/image';
import { Maximize2, X } from 'lucide-react';

// Import Swiper styles
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import 'swiper/css/zoom';

interface PropertyGalleryProps {
    images: string[];
    propertyLabel?: string;
}

export const PropertyGallery = ({ images, propertyLabel }: PropertyGalleryProps) => {
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const dialogRef = useRef<HTMLDialogElement>(null);

    // <dialog> nativo: showModal() aporta capa superior, foco contenido, resto de la
    // página inerte, Esc y devolución del foco al cerrar. Sin role/aria-modal ni trampa de foco manual.
    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (isFullScreen && !dialog.open) dialog.showModal();
        if (!isFullScreen && dialog.open) dialog.close();
    }, [isFullScreen]);

    if (!images || images.length === 0) {
        return (
            <div className="h-[70vh] w-full bg-slate-100 flex items-center justify-center">
                <p className="font-serif text-slate-400">Sin imágenes disponibles</p>
            </div>
        );
    }

    const toggleFullScreen = () => setIsFullScreen(!isFullScreen);

    // Only load images within 1 slide of the active slide (current, previous, next)
    const shouldLoadSlide = (index: number) => {
        if (index <= 1) return true; // Always load first two slides
        const distance = Math.abs(index - activeIndex);
        const wrapDistance = images.length - distance;
        return Math.min(distance, wrapDistance) <= 1;
    };

    return (
        <>
            <div className="relative h-[80vh] w-full overflow-hidden bg-black group">
                <Swiper
                    modules={[Navigation, Pagination, Autoplay]}
                    navigation
                    pagination={{ clickable: true }}
                    autoplay={{ delay: 5000 }}
                    loop={true}
                    onSlideChange={(swiper: SwiperType) => setActiveIndex(swiper.realIndex)}
                    className="h-full w-full"
                >
                    {images.map((img, index) => (
                        <SwiperSlide key={index} onClick={toggleFullScreen} className="cursor-pointer">
                            <div className="relative h-full w-full">
                                {shouldLoadSlide(index) ? (
                                    <Image
                                        src={img}
                                        alt={propertyLabel ? `${propertyLabel} — foto ${index + 1}` : `Imagen ${index + 1}`}
                                        fill
                                        className="object-contain"
                                        priority={index === 0}
                                        loading={index === 0 ? 'eager' : 'lazy'}
                                        sizes="100vw"
                                    />
                                ) : (
                                    <div className="h-full w-full bg-slate-900" />
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
                            </div>
                        </SwiperSlide>
                    ))}
                </Swiper>

                {/* Overlay Minimalista */}
                <div className="absolute bottom-12 left-12 z-10 pointer-events-none">
                    <span className="text-white/60 text-[10px] tracking-[0.4em] uppercase">Galería</span>
                </div>

                {/* Botón Pantalla Completa */}
                <button
                    onClick={toggleFullScreen}
                    className="absolute top-8 right-8 z-20 bg-white/10 hover:bg-white/20 backdrop-blur-md p-3 rounded-full text-white transition-all opacity-0 group-hover:opacity-100 duration-500"
                    aria-label="Pantalla completa"
                >
                    <Maximize2 size={24} />
                </button>
            </div>

            {/* Modal Pantalla Completa (el contenido solo se monta mientras está abierto) */}
            <dialog
                ref={dialogRef}
                aria-label="Galería"
                onClose={() => setIsFullScreen(false)}
                className="m-0 h-full max-h-none w-full max-w-none items-center justify-center border-0 bg-black p-0 open:flex animate-fadeIn"
            >
                {isFullScreen && (
                    <>
                        <button
                            onClick={toggleFullScreen}
                            className="absolute top-6 right-6 z-50 text-white/70 hover:text-white transition-colors"
                            aria-label="Cerrar"
                        >
                            <X size={40} strokeWidth={1} />
                        </button>

                        <Swiper
                            modules={[Navigation, Pagination, Keyboard]}
                            navigation
                            pagination={{
                                type: 'fraction',
                                modifierClass: 'swiper-pagination-custom-',
                                renderFraction: function (currentClass, totalClass) {
                                    return '<span class="' + currentClass + '"></span> / <span class="' + totalClass + '"></span>';
                                }
                            }}
                            keyboard={{ enabled: true }}
                            loop={true}
                            className="h-full w-full"
                        >
                            {images.map((img, index) => (
                                <SwiperSlide key={index} className="flex items-center justify-center bg-black">
                                    <div className="relative w-[90vw] h-[90vh]">
                                        <Image
                                            src={img}
                                            alt={propertyLabel ? `${propertyLabel} — foto ${index + 1}` : `Foto ${index + 1}`}
                                            fill
                                            className="object-contain shadow-2xl"
                                            sizes="90vw"
                                        />
                                    </div>
                                </SwiperSlide>
                            ))}
                        </Swiper>

                        <style jsx global>{`
                            .swiper-pagination-fraction {
                                color: white;
                                font-family: serif;
                                bottom: 2rem;
                                letter-spacing: 0.1em;
                            }
                        `}</style>
                    </>
                )}
            </dialog>
        </>
    );
};
