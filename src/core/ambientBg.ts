/**
 * The page background: the colour the stylesheet gives the page, with a one-pixel grain.
 */
import { createPrng } from './prng';

/** How far a grain pixel strays from the page's colour, 0 to 255. */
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
    // Computed colours always read "rgb(r, g, b)"
    const [r = 0, g = 0, b = 0] = getComputedStyle(document.body).backgroundColor.match(/\d+/g)?.map(Number) ?? [];

    for (let i = 0; i < data.length; i += 4) {
        // One shift for all three channels, so the grain stays grey instead of speckled with colour
        const shift = Math.round((rand() - 0.5) * 2 * GRAIN);
        data[i] = r + shift;
        data[i + 1] = g + shift;
        data[i + 2] = b + shift;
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
    // A mouse connected to a tablet changes the colour too
    window.matchMedia('(pointer: coarse)').addEventListener('change', repaint);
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
