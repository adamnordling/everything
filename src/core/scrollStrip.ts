// Styled by styles/scrollStrip.css, through the classes set here

/** The wheel scrolls a one-line strip sideways, and at either end the page. */
export function scrollByWheel(strip: HTMLElement): void {
    strip.addEventListener(
        'wheel',
        event => {
            const move = event.deltaY + event.deltaX;
            const room = move < 0 ? strip.scrollLeft : strip.scrollWidth - strip.clientWidth - strip.scrollLeft;
            if (move !== 0 && room > 1) {
                event.preventDefault();
                strip.scrollLeft += move;
            }
        },
        { passive: false }
    );
}

/** A one-line strip: the mouse can drag or wheel it (touch already swipes), and the ends that hide more fade. */
export function initStrip(strip: HTMLElement): void {
    scrollByWheel(strip);

    const edges = (): void => {
        strip.classList.toggle('fade-left', strip.scrollLeft > 4);
        strip.classList.toggle('fade-right', strip.scrollWidth - strip.clientWidth - strip.scrollLeft > 4);
    };
    strip.addEventListener('scroll', edges, { passive: true });
    new ResizeObserver(edges).observe(strip);
    new MutationObserver(edges).observe(strip, { childList: true });

    let from: { x: number; left: number } | undefined;
    let dragged = false;
    strip.addEventListener('pointerdown', event => {
        dragged = false;
        if (event.pointerType === 'mouse' && event.button === 0) from = { x: event.clientX, left: strip.scrollLeft };
    });
    strip.addEventListener('pointermove', event => {
        if (!from) return;
        const dx = event.clientX - from.x;
        if (!dragged) {
            if (Math.abs(dx) < 5) return;
            // Captured only once it is a drag, so that a plain click still reaches its button
            dragged = true;
            strip.setPointerCapture(event.pointerId);
            strip.classList.add('is-dragging');
        }
        strip.scrollLeft = from.left - dx;
    });
    const end = (): void => {
        from = undefined;
        strip.classList.remove('is-dragging');
    };
    strip.addEventListener('pointerup', end);
    strip.addEventListener('pointercancel', end);
    // A press that left before it became a drag must not carry on when the mouse returns
    strip.addEventListener('pointerleave', () => {
        if (!dragged) end();
    });
    strip.addEventListener(
        'click',
        event => {
            // detail is 0 for a keyboard press, which is never the end of a drag
            if (dragged && event.detail) event.stopPropagation();
        },
        true
    );
}
