/** The before/after slider with zoom, shared by the single and batch previews. */
export interface CompareView {
    before: HTMLImageElement;
    after: HTMLImageElement;
    /** Covers the pictures when there is nothing to compare. */
    note: HTMLElement;
    afterTag: HTMLElement;
    fit: () => void;
}

export function initCompareView(card: HTMLElement, sourceWidth: () => number): CompareView {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- lets callers name the element type
    const find = <T extends Element = HTMLElement>(selector: string): T => {
        const el = card.querySelector<T>(selector);
        if (!el) throw new Error(`Compare preview is missing ${selector}`);
        return el;
    };
    const box = find('.ip-compare-box');
    const canvasWrap = find('.ip-compare-canvas-wrap');
    const before = find<HTMLImageElement>('.ip-compare-canvas-wrap > .ip-compare-img');
    const after = find<HTMLImageElement>('.ip-compare-after-wrap > .ip-compare-img');
    const afterWrap = find('.ip-compare-after-wrap');
    const handle = find('.ip-compare-handle');
    const range = find<HTMLInputElement>('.ip-slider-bar input');
    const zoomBtns = card.querySelectorAll<HTMLButtonElement>('[data-zoom]');

    function setSplitPercent(pct: number): void {
        const clamped = Math.max(0, Math.min(100, pct));
        afterWrap.style.clipPath = `inset(0 0 0 ${clamped}%)`;
        handle.style.left = `${clamped}%`;
        range.value = String(Math.round(clamped));
    }

    function applyZoom(zoomVal: string): void {
        zoomBtns.forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-zoom') === zoomVal);
        });
        if (zoomVal === 'fit') {
            canvasWrap.classList.remove('is-zoomed', 'is-pixelated');
            before.style.width = '';
            after.style.width = '';
        } else {
            const factor = parseFloat(zoomVal) || 1;
            const scaledW = `${Math.round((sourceWidth() || before.naturalWidth || 512) * factor)}px`;
            canvasWrap.classList.add('is-zoomed');
            canvasWrap.classList.toggle('is-pixelated', factor >= 2);
            before.style.width = scaledW;
            after.style.width = scaledW;
        }
    }

    let dragging = false;
    handle.addEventListener('pointerdown', (e: PointerEvent) => {
        e.preventDefault();
        dragging = true;
        handle.setPointerCapture(e.pointerId);
    });
    window.addEventListener('pointermove', (e: PointerEvent) => {
        if (!dragging) return;
        const rect = box.getBoundingClientRect();
        setSplitPercent(((e.clientX - rect.left) / Math.max(1, rect.width)) * 100);
    });
    window.addEventListener('pointerup', () => {
        dragging = false;
    });
    range.addEventListener('input', () => {
        setSplitPercent(parseFloat(range.value));
    });
    zoomBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            applyZoom(btn.getAttribute('data-zoom') ?? 'fit');
        });
    });

    return {
        before,
        after,
        note: find('.ip-nonimage-preview'),
        afterTag: find('.ip-corner-tag.right'),
        fit: (): void => {
            applyZoom('fit');
        }
    };
}
