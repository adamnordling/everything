// On touch screens a box that scrolls inside a scrolling page traps the finger, so these
// boxes are cut short instead and opened in full with a button. Desktop keeps its scroll boxes.

/** Keep in step with the media query in styles/readMore.css. */
const TOUCH = '(max-width: 1024px), (pointer: coarse)';

interface Rule {
    box: string;
    /** What one entry is. Without it the box is running text, cut by height and opened with "Read all". */
    items?: string;
    /** Entries shown before the cut. */
    show?: number;
    /** Only where the box would otherwise scroll. */
    media?: string;
}

const RULES: Rule[] = [
    { box: '#news-list', items: ':scope > li', show: 5 },
    { box: '.spe-rows', items: 'tr', show: 6 }, // the header row and five teams
    { box: '.spe-standings.is-minor .spe-rows', items: 'tr', show: 4 },
    { box: '.spe-games', items: ':scope > li', show: 3 },
    { box: '.jt-list', items: ':scope > *', show: 3 },
    { box: '.jt-company-ad p' },
    { box: '.cv-jobs', items: '.cv-job', show: 3 },
    { box: '#cv-bank-list', items: ':scope > *', show: 3 },
    { box: '.cv-ad div' },
    { box: '.cv-parser ul', items: ':scope > li', show: 4 },
    { box: '.pc-parts', items: '.pc-row', show: 5, media: '(min-width: 900px)' },
    { box: '.ss-grid', items: ':scope > *', show: 4 },
    { box: '.cf-deck-tree', items: ':scope > *', show: 4 },
    { box: '.cs-extract-list', items: '.cs-extract-item', show: 3 },
    { box: '.cs-diff-lines' },
    { box: '.tt-diff' },
    { box: '.tt-re-marked' },
    { box: '.fv-pane-body' },
    { box: '.fg-files', items: 'li', show: 4 },
    { box: '.hc-csp-entries', items: '.hc-csp-entry', show: 3 },
    { box: '.po-models', items: '.po-model', show: 5 },
    { box: '.file-list-stream', items: ':scope > *', show: 6 },
    { box: '.sc-table-wrap', items: 'tr', show: 8 },
    { box: '.ts-laps', items: ':scope > li', show: 5 },
    { box: '.dl-native .terminal-code-body' },
    { box: '.winopt-container .terminal-code-body' },
    { box: 'textarea.terminal-code-area[readonly]' }
];

const TEXT_HEIGHT = 220;
const LIST_HEIGHT = 560;
/** A button that would reveal less than this is not worth showing. */
const SLACK = 48;

// Kept in memory only, so every visit starts folded
const expanded = new Set<string>();
const buttons = new WeakMap<HTMLElement, HTMLButtonElement>();

/** Height that shows the first entries and part of the next, or the text height. */
function limitOf(box: HTMLElement, rule: Rule): number {
    if (!rule.items) return TEXT_HEIGHT;
    const items = box.querySelectorAll<HTMLElement>(rule.items);
    const show = rule.show ?? 4;
    const last = items[show - 1];
    const next = items[show];
    if (!last || !next) return Infinity;
    const end = last.getBoundingClientRect().bottom - box.getBoundingClientRect().top + box.scrollTop;
    return Math.min(end + Math.min(next.offsetHeight / 2, SLACK), LIST_HEIGHT);
}

function buttonFor(box: HTMLElement, key: () => string): HTMLButtonElement {
    let button = buttons.get(box);
    if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'rm-btn';
        button.addEventListener('click', () => {
            const id = key();
            const open = !expanded.delete(id);
            if (open) expanded.add(id);
            update();
            if (!open) box.scrollIntoView({ block: 'nearest' });
        });
        // Keyboard focus must never land on something that is cut off
        box.addEventListener('focusin', event => {
            const target = event.target as HTMLElement;
            if (!box.classList.contains('is-clamped') || !target.matches(':focus-visible')) return;
            if (target.getBoundingClientRect().bottom > box.getBoundingClientRect().bottom) button?.click();
        });
        buttons.set(box, button);
    }
    if (box.nextElementSibling !== button) box.after(button);
    return button;
}

function fold(box: HTMLElement, rule: Rule, index: number): void {
    const key = (): string =>
        `${location.hash} ${box.dataset['rmKey'] ?? (box.id || box.getAttribute('aria-label') || `${rule.box} ${String(index)}`)}`;
    // Not on screen: nothing to measure, and whatever was closed starts folded next time
    if (!box.getClientRects().length) {
        expanded.delete(key());
        const button = buttons.get(box);
        if (button && !button.hidden) button.hidden = true;
        return;
    }
    const open = expanded.has(key());
    const textarea = box instanceof HTMLTextAreaElement;
    let cut: boolean;
    let long: boolean;

    if (textarea) {
        // A textarea has no content height of its own, so it is opened by setting one
        box.style.height = '';
        long = box.scrollHeight - box.clientHeight > SLACK;
        cut = long && !open;
        if (long && open) box.style.height = `${String(box.scrollHeight + box.offsetHeight - box.clientHeight)}px`;
    } else {
        // toggle, not add: add() counts as a change even when nothing changes, and would loop the observer
        box.classList.toggle('rm-box', true);
        const limit = limitOf(box, rule);
        long = box.scrollHeight - limit > SLACK;
        // Something opened inside the box (a story, a dropdown) needs the room while it is open
        cut = long && !open && !box.querySelector('.is-open, [aria-expanded="true"]');
        if (cut) {
            box.style.setProperty('--rm-max', `${String(Math.round(limit))}px`);
            box.scrollTop = 0;
        }
    }
    box.classList.toggle('is-clamped', cut);

    if (!long && !buttons.has(box)) return;
    const button = buttonFor(box, key);
    const label = open ? 'Show less' : rule.items ? 'Read more' : 'Read all';
    if (button.textContent !== label) button.textContent = label;
    if (button.getAttribute('aria-expanded') !== String(open)) button.setAttribute('aria-expanded', String(open));
    const hidden = !long || (!open && !cut);
    if (button.hidden !== hidden) button.hidden = hidden;
}

function unfold(box: HTMLElement): void {
    box.classList.remove('rm-box', 'is-clamped');
    box.style.removeProperty('--rm-max');
    if (box instanceof HTMLTextAreaElement) box.style.height = '';
    buttons.get(box)?.remove();
}

function update(): void {
    const touch = window.matchMedia(TOUCH).matches;
    // Runs on every DOM change, and without touch there is only something to do if a box is still folded
    if (!touch && !document.querySelector('.rm-box, .rm-btn')) return;
    // A later rule for the same box wins
    const found = new Map<HTMLElement, [Rule, number]>();
    for (const rule of RULES) {
        const applies = touch && (!rule.media || window.matchMedia(rule.media).matches);
        document.querySelectorAll<HTMLElement>(rule.box).forEach((box, index) => {
            if (applies) found.set(box, [rule, index]);
            else if (box.classList.contains('rm-box') || buttons.get(box)?.isConnected) unfold(box);
        });
    }
    found.forEach(([rule, index], box) => {
        fold(box, rule, index);
    });
}

/** Ticking text, as in a clock, changes no box's height, and measuring them all every time is slow on a phone. */
const isTick = ({ type, target, addedNodes, removedNodes }: MutationRecord): boolean =>
    type === 'childList' &&
    (target as Element).closest('[data-ticks]') !== null &&
    [...addedNodes, ...removedNodes].every(node => node.nodeType === Node.TEXT_NODE);

/** Watches the page, since tools and their lists are built long after load. */
export function initReadMore(): void {
    let queued = false;
    const schedule = (): void => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
            queued = false;
            update();
        });
    };
    new MutationObserver(changes => {
        if (!changes.every(isTick)) schedule();
    }).observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'hidden', 'open', 'aria-expanded']
    });
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', schedule);
    // Late images, and script text set through a form
    for (const type of ['load', 'input', 'change', 'click']) document.addEventListener(type, schedule, true);
    schedule();
}
