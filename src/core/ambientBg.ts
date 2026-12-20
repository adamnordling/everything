/**
 * The page background: soft black or soft grey-white, after the theme on <html>, with a one-pixel grain.
 */
import { createPrng } from './prng';

/** The colour behind the grain in each theme as red, green and blue, and how far a grain pixel strays, all 0 to 255. */
const DARK = [24, 24, 24] as const;
// #dfe1e6: a cool light grey, so each channel needs its own value
const LIGHT = [223, 225, 230] as const;
const GRAIN = 9;

/** The grain is mixed into the tile itself: an overlay blend leaves black without any. */
function buildGrainTile(): HTMLCanvasElement {
    const size = 128;
    const tile = document.createElement('canvas');
    tile.width = size;
    tile.height = size;
    const ctx = tile.getContext('2d');
    if (!ctx) return tile;

    const img = ctx.createImageData(size, size);
    const data = img.data;
    const rand = createPrng(90210);
    const base = document.documentElement.dataset['theme'] === 'light' ? LIGHT : DARK;

    for (let i = 0; i < data.length; i += 4) {
        // One shift for all three channels, so the grain stays grey instead of speckled with colour
        const shift = Math.round((rand() - 0.5) * 2 * GRAIN);
        data[i] = base[0] + shift;
        data[i + 1] = base[1] + shift;
        data[i + 2] = base[2] + shift;
        data[i + 3] = 255;
    }

    ctx.putImageData(img, 0, 0);
    // Popups lay the same grain behind their content
    document.documentElement.style.setProperty('--grain', `url(${tile.toDataURL()})`);
    return tile;
}

export function initAmbientBackground(): void {
    const existing = document.getElementById('ambient-bg-canvas');
    let bgCanvas: HTMLCanvasElement;

    if (existing instanceof HTMLCanvasElement) {
        bgCanvas = existing;
    } else {
        bgCanvas = document.createElement('canvas');
        bgCanvas.id = 'ambient-bg-canvas';
        bgCanvas.className = 'ambient-bg-canvas';
        bgCanvas.setAttribute('aria-hidden', 'true');
        document.body.prepend(bgCanvas);
    }

    let grain = buildGrainTile();
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    let resizeTimer: number | undefined;

    const draw = (): void => {
        const vv = window.visualViewport;
        const w = (isMobile && vv ? Math.max(1, vv.width) : Math.max(1, window.innerWidth)) | 0;
        const h = (isMobile && vv ? Math.max(1, vv.height) : Math.max(1, window.innerHeight)) | 0;

        if (bgCanvas.width !== w || bgCanvas.height !== h) {
            bgCanvas.width = w;
            bgCanvas.height = h;
        }

        const ctx = bgCanvas.getContext('2d', { alpha: false });
        const pattern = ctx?.createPattern(grain, 'repeat');
        if (!ctx || !pattern) return;
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, w, h);
    };

    draw();

    // Browsers may discard canvas pixels (backgrounded app, graphics reset), the offscreen tile included
    const repaint = (): void => {
        grain = buildGrainTile();
        draw();
    };
    bgCanvas.addEventListener('contextrestored', repaint);
    new MutationObserver(repaint).observe(document.documentElement, { attributeFilter: ['data-theme'] });
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') repaint();
    });

    window.addEventListener(
        'resize',
        () => {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(draw, isMobile ? 150 : 80);
        },
        { passive: true }
    );
}
