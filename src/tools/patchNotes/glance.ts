import { el } from '../../core/dom';
import type { Change, ChromaSet, Collection, Group, Notes, Skin, Verdict } from './types';

type Jump = (anchor: string) => void;

const LANES: { verdict: Verdict; label: string }[] = [
    { verdict: 'buff', label: 'Buffed' },
    { verdict: 'nerf', label: 'Nerfed' },
    { verdict: 'mixed', label: 'Mixed' },
    { verdict: 'adjust', label: 'Changed' },
    { verdict: 'added', label: 'New' },
    { verdict: 'removed', label: 'Removed' },
    { verdict: 'fix', label: 'Bug fixes' }
];

function button(className: string, label: string, anchor: string, jump: Jump): HTMLButtonElement {
    const b = el('button', className, label);
    b.type = 'button';
    b.addEventListener('click', () => {
        jump(anchor);
    });
    return b;
}

function entry(change: Change, jump: Jump): HTMLButtonElement {
    const b = button('pn-entry', change.name, change.anchor, jump);
    if (change.hint) b.title = change.hint;
    if (change.icon) {
        const icon = el('img', 'pn-icon');
        icon.src = change.icon;
        icon.alt = '';
        icon.loading = 'lazy';
        icon.referrerPolicy = 'no-referrer';
        b.prepend(icon);
    }
    return b;
}

/** One heading's champions, items, runes or augments, sorted into buffed, nerfed and the rest. */
function groupBox(group: Group, jump: Jump): HTMLElement {
    const box = el('section', 'pn-group');
    const total = group.changes.length + group.notes.length;
    const head = el('div', 'pn-group-head');
    head.append(
        button('pn-group-title', group.label, group.anchor, jump),
        el('span', 'pn-group-count', `${String(total)} ${total === 1 ? 'change' : 'changes'}`)
    );
    box.append(head);
    for (const { verdict, label } of LANES) {
        const changes = group.changes.filter(c => c.verdict === verdict);
        if (!changes.length) continue;
        const lane = el('div', `pn-lane is-${verdict}`);
        const entries = el('div', 'pn-entries');
        entries.append(...changes.map(c => entry(c, jump)));
        lane.append(el('span', 'pn-lane-label', `${label} · ${String(changes.length)}`), entries);
        box.append(lane);
    }
    if (group.notes.length) {
        const list = el('ul', 'pn-notes');
        list.append(
            ...group.notes.map(note => {
                return el('li', `pn-note-line is-${note.verdict}`, note.text);
            })
        );
        box.append(list);
    }
    return box;
}

/** A picture with a name under it. Colours of chromas can be tried out on the picture. */
function card(name: string, link: string, image: string | undefined, price: string | undefined): HTMLElement {
    const item = el('li', 'pn-card');
    const frame = el('div', 'pn-card-image');
    if (image) {
        const picture = el('img');
        picture.alt = '';
        picture.loading = 'lazy';
        picture.referrerPolicy = 'no-referrer';
        picture.addEventListener('error', () => {
            picture.remove();
        });
        picture.src = image;
        frame.append(picture);
    }
    const caption = el('a', 'pn-card-name', name);
    caption.href = link;
    caption.target = '_blank';
    caption.rel = 'noopener noreferrer';
    item.append(frame, caption);
    if (price) item.append(el('span', 'pn-card-price', price));
    return item;
}

/** Swatches on the picture: pointing at one tints the skin in that colour, clicking keeps it. */
function addSwatches(item: HTMLElement, set: ChromaSet): void {
    const frame = item.querySelector('.pn-card-image');
    if (!frame || !set.chromas.length) return;
    const tint = el('span', 'pn-tint');
    const row = el('div', 'pn-swatches');
    let pinned: HTMLButtonElement | undefined;
    const show = (color: string | undefined): void => {
        if (color) tint.style.setProperty('--tint', color);
        tint.classList.toggle('is-on', Boolean(color));
    };
    const colorOf = (b: HTMLButtonElement | undefined): string | undefined => b?.dataset['color'];
    for (const chroma of set.chromas) {
        const swatch = el('button', 'pn-swatch');
        swatch.type = 'button';
        swatch.style.background = chroma.color;
        swatch.dataset['color'] = chroma.color;
        swatch.title = chroma.name;
        swatch.setAttribute('aria-label', `Show the ${chroma.name} chroma`);
        swatch.setAttribute('aria-pressed', 'false');
        for (const on of ['mouseenter', 'focus']) {
            swatch.addEventListener(on, () => {
                show(chroma.color);
            });
        }
        for (const off of ['mouseleave', 'blur']) {
            swatch.addEventListener(off, () => {
                show(colorOf(pinned));
            });
        }
        swatch.addEventListener('click', () => {
            pinned = pinned === swatch ? undefined : swatch;
            row.querySelectorAll('.pn-swatch').forEach(s => {
                s.setAttribute('aria-pressed', String(s === pinned));
            });
            show(colorOf(pinned));
        });
        row.append(swatch);
    }
    frame.append(tint, row);
    item.append(el('span', 'pn-card-price', `${String(set.chromas.length)} chroma${set.chromas.length === 1 ? '' : 's'}`));
}

const heading = (text: string): HTMLElement => el('h4', 'pn-group-title', text);

function skinSection(skins: Skin[]): HTMLElement {
    const box = el('section', 'pn-group');
    const list = el('ul', 'pn-cards');
    list.append(...skins.map(s => card(s.name, s.link, s.image, s.price)));
    box.append(heading(`Skins · ${String(skins.length)}`), list);
    return box;
}

function chromaSection(sets: ChromaSet[]): HTMLElement {
    const box = el('section', 'pn-group');
    const list = el('ul', 'pn-cards');
    for (const set of sets) {
        const item = card(set.name, set.link, set.image, undefined);
        addSwatches(item, set);
        list.append(item);
    }
    box.append(
        heading(`Chromas · ${String(sets.length)}`),
        el('p', 'pn-fineprint', 'Point at a colour to try it on the skin. Colours are close, not exact.'),
        list
    );
    return box;
}

/** Emotes, icons and the like: every one, as tiny pictures with the name on hover. */
function collectionSection({ label, items }: Collection): HTMLElement {
    const box = el('section', 'pn-group');
    const list = el('ul', 'pn-mini');
    for (const { name, image } of items) {
        const item = el('li', image ? 'pn-mini-item' : 'pn-mini-item is-text');
        item.title = name;
        if (image) {
            const picture = el('img');
            picture.alt = name;
            picture.loading = 'lazy';
            picture.referrerPolicy = 'no-referrer';
            picture.src = image;
            item.append(picture);
        } else {
            item.textContent = name;
        }
        list.append(item);
    }
    box.append(heading(`${label} · ${String(items.length)}`), list);
    return box;
}

/** What changed, right under the banner: where to jump, who was buffed or nerfed, new cosmetics and key lines. */
export function glance(notes: Notes, jump: Jump): HTMLElement | undefined {
    const { jumps, groups, skins, chromas, collections, lines } = notes.summary;
    if (![jumps, groups, skins, chromas, collections, lines].some(part => part.length)) return undefined;
    const box = el('section', 'pn-summary');
    box.append(el('h3', 'pn-summary-title', 'Summary'));
    if (jumps.length) {
        const nav = el('nav', 'pn-jumps');
        nav.setAttribute('aria-label', 'Jump to a part of the notes');
        nav.append(
            el('span', 'pn-jumps-label', 'Jump to'),
            ...jumps.map(j => button('pn-jump', j.count ? `${j.label} · ${String(j.count)}` : j.label, j.anchor, jump))
        );
        box.append(nav);
    }
    box.append(...groups.map(group => groupBox(group, jump)));
    if (groups.length) {
        box.append(
            el(
                'p',
                'pn-fineprint',
                'Buffed and nerfed are judged from the wording of each line, so a few may be off. Hover a name to see the line behind it.'
            )
        );
    }
    if (skins.length) box.append(skinSection(skins));
    if (chromas.length) box.append(chromaSection(chromas));
    box.append(...collections.map(collectionSection));
    if (lines.length) {
        const list = el('dl', 'pn-summary-list');
        for (const { label, text } of lines) list.append(el('dt', undefined, label), el('dd', undefined, text));
        box.append(list);
    }
    return box;
}
