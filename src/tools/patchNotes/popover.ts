import { el } from '../../core/dom';

/** One panel is shared by every name in the summary: it shows whatever was pointed at last. */
let panel: HTMLElement | undefined;
let owner: HTMLElement | undefined;
let pinned = false;
let openTimer: number | undefined;
let closeTimer: number | undefined;

const CLOSE_DELAY_MS = 180;
const OPEN_DELAY_MS = 90;

function close(): void {
    window.clearTimeout(openTimer);
    window.clearTimeout(closeTimer);
    pinned = false;
    if (panel) panel.hidden = true;
    owner?.removeAttribute('aria-describedby');
    owner?.setAttribute('aria-expanded', 'false');
    owner = undefined;
}

export const closeDetail = close;

/** Closes soon, unless the pointer reaches the panel first: long lists have to be scrollable. */
function closeSoon(): void {
    if (pinned) return;
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(close, CLOSE_DELAY_MS);
}

function ensure(): HTMLElement {
    if (panel) return panel;
    const shared = el('div', 'pn-pop pn-text');
    shared.id = 'pn-pop';
    shared.setAttribute('role', 'tooltip');
    shared.hidden = true;
    shared.addEventListener('pointerenter', () => {
        window.clearTimeout(closeTimer);
    });
    shared.addEventListener('pointerleave', closeSoon);
    document.body.append(shared);
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') close();
    });
    document.addEventListener('pointerdown', e => {
        const target = e.target instanceof Node ? e.target : undefined;
        if (pinned && target && !shared.contains(target) && !owner?.contains(target)) close();
    });
    // The panel would be left behind by the page; scrolling inside it is fine
    document.addEventListener(
        'scroll',
        e => {
            if (!shared.hidden && !(e.target instanceof Node && shared.contains(e.target))) close();
        },
        { capture: true, passive: true }
    );
    window.addEventListener('resize', close);
    panel = shared;
    return shared;
}

/** Below the name if it fits, else above it, and never off the screen. */
function place(trigger: HTMLElement, shared: HTMLElement): void {
    shared.hidden = false;
    const at = trigger.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = shared;
    const left = Math.max(8, Math.min(at.left, window.innerWidth - width - 8));
    const below = at.bottom + 6;
    const top = below + height <= window.innerHeight - 8 ? below : Math.max(8, at.top - height - 6);
    shared.style.left = `${String(left)}px`;
    shared.style.top = `${String(top)}px`;
}

/**
 * Shows `content` beside `trigger` while it is pointed at or focused. A click keeps it open, which is how it works on
 * a touch screen, and Escape or a click elsewhere closes it.
 */
export function attachDetail(trigger: HTMLElement, content: () => Node): void {
    trigger.tabIndex = 0;
    trigger.setAttribute('aria-expanded', 'false');
    const open = (): void => {
        window.clearTimeout(closeTimer);
        const shared = ensure();
        if (owner && owner !== trigger) {
            owner.removeAttribute('aria-describedby');
            owner.setAttribute('aria-expanded', 'false');
            pinned = false;
        }
        shared.replaceChildren(content());
        shared.scrollTop = 0;
        owner = trigger;
        trigger.setAttribute('aria-describedby', 'pn-pop');
        trigger.setAttribute('aria-expanded', 'true');
        place(trigger, shared);
    };
    trigger.addEventListener('pointerenter', e => {
        if (e.pointerType !== 'mouse') return;
        window.clearTimeout(closeTimer);
        openTimer = window.setTimeout(open, OPEN_DELAY_MS);
    });
    trigger.addEventListener('pointerleave', () => {
        window.clearTimeout(openTimer);
        closeSoon();
    });
    trigger.addEventListener('focus', open);
    trigger.addEventListener('blur', closeSoon);
    trigger.addEventListener('click', () => {
        if (owner === trigger && pinned) {
            close();
            return;
        }
        if (owner !== trigger) open();
        pinned = true;
    });
}
