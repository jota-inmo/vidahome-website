import { describe, it, expect } from 'vitest';
import { extractYouTubeId, readVideoIds, youtubeThumbUrl, youtubeEmbedUrl, youtubeWatchUrl } from './youtube';

const ID = 'dQw4w9WgXcQ';

describe('extractYouTubeId', () => {
    it.each([
        [`https://www.youtube.com/watch?v=${ID}`],
        [`https://youtube.com/watch?v=${ID}&t=30s`],
        [`https://m.youtube.com/watch?v=${ID}`],
        [`https://youtu.be/${ID}?si=abc`],
        [`https://www.youtube.com/shorts/${ID}`],
        [`https://www.youtube.com/embed/${ID}`],
        [`https://www.youtube-nocookie.com/embed/${ID}`],
        [`https://www.youtube.com/live/${ID}`],
        [`youtu.be/${ID}`],
    ])('reconoce %s', (url) => expect(extractYouTubeId(url)).toBe(ID));

    it.each([
        [''], [null], [undefined], [42], ['hola'], [ID],
        ['https://vimeo.com/123456789'],
        ['https://www.youtube.com/watch?v=corto'],
        [`https://evil.example/?u=youtube.com/watch?v=${ID}`],
        [`https://youtube.com.evil.example/watch?v=${ID}`],
        [`javascript:alert(1)//youtube.com/watch?v=${ID}`],
        [`https://youtu.be/${ID}XYZ`],
    ])('rechaza %s', (url) => expect(extractYouTubeId(url)).toBeNull());
});

describe('readVideoIds', () => {
    it('lee los dos y descarta lo que no es de YouTube', () => {
        expect(readVideoIds({ video_url: `https://youtu.be/${ID}`, short_url: 'https://vimeo.com/1' })).toEqual({ videoId: ID, shortId: null });
    });
    it('sin overrides o con valores raros no rompe', () => {
        expect(readVideoIds(null)).toEqual({ videoId: null, shortId: null });
        expect(readVideoIds({ video_url: 7, short_url: {} })).toEqual({ videoId: null, shortId: null });
    });
});

describe('urls', () => {
    it('miniatura estática, reproductor sin cookies y enlace a YouTube', () => {
        expect(youtubeThumbUrl(ID)).toBe(`https://i.ytimg.com/vi/${ID}/hqdefault.jpg`);
        expect(youtubeEmbedUrl(ID)).toContain('youtube-nocookie.com/embed/' + ID);
        expect(youtubeWatchUrl(ID, 'short')).toBe(`https://www.youtube.com/shorts/${ID}`);
        expect(youtubeWatchUrl(ID, 'video')).toBe(`https://www.youtube.com/watch?v=${ID}`);
    });
});
