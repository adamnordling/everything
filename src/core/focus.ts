// =============================================================================
// OVERLAYS: FOCUS MOVES IN, STAYS IN, AND COMES BACK; A CLICK OUTSIDE CLOSES
// =============================================================================

// By the inline style, since a closed modal is still on screen while it fades out
const OVERLAYS = '.modal-backdrop[style*="display: flex"], .app-sidebar.drawer-open';
const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';

const isShown = (node: Element): boolean => node.getClientRects().length > 0;

let isFocusFromKeyboard = false;

/**
 * Space pressed on a button reached with Tab, which the button itself answers to.
 * A button that was clicked keeps the focus too, but then Space is meant for the tool.
 */
export const isSpaceOnButton = (event: KeyboardEvent): boolean =>
    event.code === 'Space' &&
    isFocusFromKeyboard &&
    event.target instanceof Element &&
    event.target.closest('button, summary, [role="button"]') !== null;

/** The overlay on top, if any is open. */
const openOverlay = (): HTMLElement | undefined =>
    [...document.querySelectorAll<HTMLElement>(OVERLAYS)].filter(isShown).at(-1);

const stops = (root: HTMLElement): HTMLElement[] =>
    [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        node => isShown(node) && !node.matches(':disabled, .visually-hidden')
    );

/** A <dialog> is the target both for its backdrop and for its own padding, so its box decides. */
const isBesideModal = (event: MouseEvent): boolean => {
    const { target, clientX: x, clientY: y } = event;
    if (target instanceof HTMLDialogElement) {
        const box = target.getBoundingClientRect();
        return x < box.left || x > box.right || y < box.top || y > box.bottom;
    }
    return target instanceof Element && target.matches('.modal-backdrop');
};

/** One set of listeners covers every modal and the mobile drawer, including ones loaded later. */
export function initOverlayFocus(): void {
    let opener: HTMLElement | null = null;
    // Where a press began: selecting text or dragging a map can end outside the modal
    let pressedBeside: EventTarget | null = null;

    document.addEventListener(
        'pointerdown',
        event => {
            isFocusFromKeyboard = false;
            pressedBeside = isBesideModal(event) ? event.target : null;
        },
        true
    );

    // Capture phase: note what was focused before a click opens something
    document.addEventListener(
        'click',
        event => {
            const wasOpen = openOverlay();
            const trigger = event.target instanceof Element ? event.target.closest<HTMLElement>(FOCUSABLE) : null;
            requestAnimationFrame(() => {
                const overlay = openOverlay();
                if (overlay && !wasOpen) {
                    opener = trigger;
                    if (!overlay.contains(document.activeElement)) stops(overlay)[0]?.focus();
                } else if (!overlay && wasOpen) {
                    // Only if nothing else has claimed focus, such as a tool opened from the drawer
                    if (document.activeElement === document.body || wasOpen.contains(document.activeElement)) {
                        opener?.focus({ preventScroll: true });
                    }
                    opener = null;
                }
            });

            const { target } = event;
            if (target !== pressedBeside || !isBesideModal(event)) return;
            pressedBeside = null;
            if (target instanceof HTMLDialogElement) target.close();
            else if (target instanceof Element) target.querySelector<HTMLElement>('[id*="close"]')?.click();
        },
        true
    );

    document.addEventListener(
        'keydown',
        event => {
            if (event.key === 'Tab') isFocusFromKeyboard = true;
            const overlay = openOverlay();
            if (!overlay) return;
            if (event.key === 'Escape') {
                // Tells listeners further out that this key press has closed its dialog
                event.preventDefault();
                overlay.querySelector<HTMLElement>('[id*="close"]')?.click();
                return;
            }
            if (event.key !== 'Tab') return;
            const items = stops(overlay);
            const first = items.at(0);
            const last = items.at(-1);
            if (!first || !last) return;
            const inside = overlay.contains(document.activeElement);
            if (event.shiftKey && (!inside || document.activeElement === first)) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && (!inside || document.activeElement === last)) {
                event.preventDefault();
                first.focus();
            }
        },
        true
    );
}
