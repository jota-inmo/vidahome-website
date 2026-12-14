import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PropertyMedia, type PropertyMediaLabels } from './PropertyMedia';

// La galería real (Swiper + next/image) tiene sus propias pruebas en navegador: aquí solo importa el selector.
vi.mock('@/components/PropertyGallery', () => ({
    PropertyGallery: ({ images }: { images: string[] }) => <div data-testid="galeria">{images.length} fotos</div>,
}));

const ID = 'dQw4w9WgXcQ';
const SID = 'rp1qvF0r888';
const labels: PropertyMediaLabels = {
    switchLabel: 'Ver fotos o vídeo',
    photos: 'Fotos',
    videoTab: 'Vídeo',
    shortTab: 'Short',
    playVideo: 'Reproducir el vídeo',
    playShort: 'Reproducir el Short',
    watchOnYoutube: 'Ver en YouTube',
};
const setup = (props: { videoId?: string | null; shortId?: string | null } = {}) =>
    render(<PropertyMedia images={['a.jpg', 'b.jpg']} propertyLabel="Piso en Gandia — Ref. 3088" labels={labels} {...props} />);

describe('PropertyMedia', () => {
    it('sin vídeo ni Short es solo la galería de siempre: sin selector', () => {
        setup();
        expect(screen.getByTestId('galeria')).toBeTruthy();
        expect(screen.queryByRole('group')).toBeNull();
        expect(screen.queryByText('Fotos')).toBeNull();
    });

    it('con vídeo empieza en Fotos y el selector marca Fotos', () => {
        setup({ videoId: ID });
        expect(screen.getByTestId('galeria')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Fotos' }).getAttribute('aria-pressed')).toBe('true');
        expect(screen.getByRole('button', { name: 'Vídeo' }).getAttribute('aria-pressed')).toBe('false');
        expect(document.querySelector('iframe')).toBeNull();
    });

    it('al elegir Vídeo ocupa el espacio de la galería con la miniatura y SIN cargar el reproductor', () => {
        setup({ videoId: ID });
        fireEvent.click(screen.getByRole('button', { name: 'Vídeo' }));
        expect(screen.queryByTestId('galeria')).toBeNull();
        expect(document.querySelector('img')?.getAttribute('src')).toBe(`https://i.ytimg.com/vi/${ID}/hqdefault.jpg`);
        expect(document.querySelector('iframe')).toBeNull();
        expect(screen.getByRole('link', { name: /Ver en YouTube/ }).getAttribute('href')).toBe(`https://www.youtube.com/watch?v=${ID}`);
    });

    it('el reproductor (youtube-nocookie) solo aparece al pulsar play', () => {
        setup({ videoId: ID });
        fireEvent.click(screen.getByRole('button', { name: 'Vídeo' }));
        fireEvent.click(screen.getByRole('button', { name: /Reproducir el vídeo/ }));
        const iframe = document.querySelector('iframe');
        expect(iframe?.getAttribute('src')).toContain(`youtube-nocookie.com/embed/${ID}`);
    });

    it('volver a Fotos desmonta el reproductor y devuelve la galería', () => {
        setup({ videoId: ID });
        fireEvent.click(screen.getByRole('button', { name: 'Vídeo' }));
        fireEvent.click(screen.getByRole('button', { name: /Reproducir el vídeo/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Fotos' }));
        expect(document.querySelector('iframe')).toBeNull();
        expect(screen.getByTestId('galeria')).toBeTruthy();
        expect(screen.queryByRole('link', { name: /Ver en YouTube/ })).toBeNull();
    });

    it('con Vídeo y Short hay tres opciones y cada una enlaza a su YouTube', () => {
        setup({ videoId: ID, shortId: SID });
        expect(screen.getAllByRole('button').filter((b) => b.hasAttribute('aria-pressed')).map((b) => b.textContent)).toEqual(['Fotos', 'Vídeo', 'Short']);
        fireEvent.click(screen.getByRole('button', { name: 'Short' }));
        expect(screen.getByRole('link', { name: /Ver en YouTube/ }).getAttribute('href')).toBe(`https://www.youtube.com/shorts/${SID}`);
    });

    it('cambiar de Vídeo a Short vuelve a pedir play (no arrastra el reproductor)', () => {
        setup({ videoId: ID, shortId: SID });
        fireEvent.click(screen.getByRole('button', { name: 'Vídeo' }));
        fireEvent.click(screen.getByRole('button', { name: /Reproducir el vídeo/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Short' }));
        expect(document.querySelector('iframe')).toBeNull();
        expect(screen.getByRole('button', { name: /Reproducir el Short/ })).toBeTruthy();
    });

    it('solo con Short ofrece Fotos y Short', () => {
        setup({ shortId: SID });
        expect(screen.getByRole('button', { name: 'Short' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Vídeo' })).toBeNull();
    });
});
