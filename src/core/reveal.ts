/** On touch screens, follows a section as it opens until all of it is in view. */
import { reducedMotion } from './dom';

const TRIGGERS = 'summary, .po-head, .ctt-accordion-header';
const SECTIONS = 'details, .po-cell, .ctt-accordion';

const SCROLL_MS = 550;
/** How long a section may take to start growing; a little over --dur-open. */
const OPENING_MS = 400;
/** Shorter moves are not worth the motion. */
const MIN_PX = 24;
const GAP_PX = 12;

const easeInOut = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

let stopFollowing: (() => void) | undefined;

function follow(section: HTMLElement, closedHeight: number): void {
    stopFollowing?.();
    const takeOver = ['touchstart', 'pointerdown', 'wheel', 'keydown'];
    let clickedAt: number | undefined;
    let scrollingSince: number | undefined;
    let from = 0;

    const stop = (): void => {
        cancelAnimationFrame(frame);
        for (const type of takeOver) window.removeEventListener(type, stop);
        stopFollowing = undefined;
    };

    const step = (now: number): void => {
        clickedAt ??= now;
        if (!section.isConnected) {
            stop();
            return;
        }
        const box = section.getBoundingClientRect();
        // The end of the section, but never past its top. Measured every frame, since it is still growing
        const grew = box.height > closedHeight + 1;
        const need = grew ? Math.min(box.bottom + GAP_PX - window.innerHeight, box.top - GAP_PX) : 0;

        if (scrollingSince === undefined) {
            if (need < MIN_PX) {
                if (now - clickedAt < OPENING_MS) frame = requestAnimationFrame(step);
                else stop();
                return;
            }
            scrollingSince = now;
            from = window.scrollY;
        }

        const t = Math.min(1, (now - scrollingSince) / SCROLL_MS);
        const goal = window.scrollY + need;
        window.scrollTo({ top: from + (goal - from) * easeInOut(t), behavior: 'instant' });
        if (t < 1) frame = requestAnimationFrame(step);
        else stop();
    };

    let frame = requestAnimationFrame(step);
    stopFollowing = stop;
    for (const type of takeOver) window.addEventListener(type, stop, { passive: true });
}

export function initReveal(): void {
    const touch = window.matchMedia('(pointer: coarse)');
    // Capture phase: the height has to be read before the click opens anything
    document.addEventListener(
        'click',
        event => {
            if (!touch.matches || reducedMotion() || !(event.target instanceof Element)) return;
            const section = event.target.closest(TRIGGERS)?.closest<HTMLElement>(SECTIONS);
            // A dialog scrolls by itself, not with the page
            if (!section || section.closest('.modal-backdrop, dialog')) return;
            follow(section, section.getBoundingClientRect().height);
        },
        true
    );
}
