import { describe, it, expect } from 'vitest';
import { buildInstagramPath, checkInstagramFile, isInstagramPath } from './instagramMedia';

const MB = 1024 * 1024;

describe('checkInstagramFile', () => {
    it('admite JPG y MP4, también en mayúsculas', () => {
        expect(checkInstagramFile('Foto.JPG', MB)).toEqual({ ok: true, mime: 'image/jpeg', ext: 'jpg' });
        expect(checkInstagramFile('video.mp4', 12 * MB)).toEqual({ ok: true, mime: 'video/mp4', ext: 'mp4' });
    });

    it.each(['foto.png', 'clip.mov', 'pagina.html', 'jpg', 'x.constructor'])('rechaza %s', (name) => {
        expect(checkInstagramFile(name, MB).ok).toBe(false);
    });

    it('aplica un máximo distinto a fotos y vídeos', () => {
        expect(checkInstagramFile('a.jpg', 8 * MB).ok).toBe(true);
        expect(checkInstagramFile('a.jpg', 8 * MB + 1).ok).toBe(false);
        expect(checkInstagramFile('a.mp4', 50 * MB).ok).toBe(true);
        expect(checkInstagramFile('a.mp4', 50 * MB + 1).ok).toBe(false);
    });

    it.each([0, -1, NaN])('rechaza el tamaño %s', (size) => {
        expect(checkInstagramFile('a.jpg', size).ok).toBe(false);
    });
});

describe('buildInstagramPath', () => {
    it('limpia tildes y espacios, y el resultado pasa isInstagramPath', () => {
        const path = buildInstagramPath('Germanías 1 (ático).JPG', 'jpg', 'abc-123');
        expect(path).toBe('instagram/germanias-1-atico-abc-123.jpg');
        expect(isInstagramPath(path)).toBe(true);
    });

    it('usa un nombre genérico si no queda ningún carácter válido', () => {
        expect(buildInstagramPath('🎄.mp4', 'mp4', 'x1')).toBe('instagram/archivo-x1.mp4');
    });
});

describe('isInstagramPath', () => {
    it.each([
        'cocina mollo (1).mp4',
        'hero-poster-cocina.jpg',
        'postiz/a.jpg',
        'instagram/../hero-poster-cocina.jpg',
        'instagram/sub/a.jpg',
        'instagram/',
        null,
    ])('rechaza %s', (path) => {
        expect(isInstagramPath(path)).toBe(false);
    });
});
