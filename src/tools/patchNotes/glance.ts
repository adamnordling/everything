import { el } from '../../core/dom';
import { attachDetail } from './popover';
import type { Change, Chroma, ChromaSet, Collection, Group, Note, Notes, Skin, Verdict } from './types';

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

const LABELS = Object.fromEntries(LANES.map(l => [l.verdict, l.label]));

function picture(src: string): HTMLImageElement {
    const icon = el('img', 'pn-icon');
    icon.src = src;
    icon.alt = '';
    icon.loading = 'lazy';
    icon.referrerPolicy = 'no-referrer';
    return icon;
}

/** A champion, item, rune or augment. Pointing at it shows every line written about it, with its pictures. */
function entry(change: Change): HTMLButtonElement {
    const b = el('button', 'pn-entry', change.name);
    b.type = 'button';
    if (change.icon) b.prepend(picture(change.icon));
    const { detail } = change;
    if (detail) {
        b.classList.add('has-detail');
        attachDetail(b, () => {
            const out = document.createDocumentFragment();
            const title = el('div', 'pn-pop-title');
            if (change.icon) title.append(picture(change.icon));
            title.append(
                el('strong', undefined, change.name),
                el('span', `pn-pop-verdict is-${change.verdict}`, LABELS[change.verdict])
            );
            out.append(title, detail.cloneNode(true));
            return out;
        });
    }
    return b;
}

/** A line of the notes that is not about one named thing. Lines with more under them show it on hover. */
function noteLine(note: Note): HTMLElement {
    const item = el('li', `pn-note-line is-${note.verdict}`);
    item.append(note.line.cloneNode(true));
    const { detail } = note;
    if (detail) {
        item.classList.add('has-detail');
        attachDetail(item, () => detail.cloneNode(true));
    }
    return item;
}

/** One heading's champions, items, runes or augments, sorted into buffed, nerfed and the rest. */
function groupBox(group: Group): HTMLElement {
    const box = el('section', 'pn-group');
    const total = group.changes.length + group.notes.length;
    const head = el('div', 'pn-group-head');
    head.append(
        el('h4', 'pn-group-title', group.label),
        el('span', 'pn-group-count', `${String(total)} ${total === 1 ? 'change' : 'changes'}`)
    );
    box.append(head);
    for (const { verdict, label } of LANES) {
        const changes = group.changes.filter(c => c.verdict === verdict);
        if (!changes.length) continue;
        const lane = el('div', `pn-lane is-${verdict}`);
        const entries = el('div', 'pn-entries');
        entries.append(...changes.map(entry));
        lane.append(el('span', 'pn-lane-label', `${label} · ${String(changes.length)}`), entries);
        box.append(lane);
    }
    if (group.notes.length) {
        const list = el('ul', 'pn-notes');
        list.append(...group.notes.map(noteLine));
        box.append(list);
    }
    return box;
}

/** Riot's RP coin, as the wiki shows it beside prices. */
const RP_ICON = 'https://wiki.leagueoflegends.com/en-us/images/RP_icon.svg';

/** A YouTube search, for watching a skin or its chromas. */
const youtube = (query: string): string => `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;

function outside(link: HTMLAnchorElement, href: string, label: string): void {
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', label);
}

/**
 * A dot for each chroma, in the corner of the picture. Pointing at one names it and tints the picture in its colour.
 */
function dots(chromas: Chroma[], frame: HTMLElement, tint: HTMLElement): HTMLElement {
    const row = el('span', 'pn-dots');
    for (const chroma of chromas) {
        const dot = el('span', 'pn-dot');
        dot.style.background = chroma.color;
        dot.dataset['name'] = chroma.name;
        dot.setAttribute('role', 'img');
        dot.setAttribute('aria-label', chroma.name);
        dot.addEventListener('pointerenter', () => {
            tint.style.setProperty('--tint', chroma.color);
            frame.classList.add('is-tinting');
        });
        dot.addEventListener('pointerleave', () => {
            frame.classList.remove('is-tinting');
        });
        row.append(dot);
    }
    return row;
}

/** A picture that opens a YouTube search, with its name, price and chroma dots on top of it. */
function card(
    name: string,
    image: string | undefined,
    chromas: Chroma[],
    search: string,
    price?: { rp?: string; note?: string }
): HTMLElement {
    const item = el('li', 'pn-card');
    const frame = el('a', 'pn-card-image');
    outside(frame, youtube(`${name} ${search}`), `Search YouTube for ${name} ${search}`);
    if (image) {
        const shot = el('img');
        shot.alt = '';
        shot.loading = 'lazy';
        shot.referrerPolicy = 'no-referrer';
        shot.addEventListener('error', () => {
            shot.remove();
        });
        shot.src = image;
        frame.append(shot);
    }
    const tint = el('span', 'pn-tint');
    const info = el('span', 'pn-info');
    info.append(el('span', 'pn-card-name', name));
    if (price?.rp) {
        const rp = el('span', 'pn-card-price');
        const coin = el('img', 'pn-rp');
        coin.src = RP_ICON;
        coin.alt = 'RP';
        coin.referrerPolicy = 'no-referrer';
        rp.append(coin, price.rp);
        info.append(rp);
    } else if (price?.note) {
        info.append(el('span', 'pn-card-price', price.note));
    }
    frame.append(tint, el('span', 'pn-play', `▶ Watch ${search}`), info);
    if (chromas.length) frame.append(dots(chromas, frame, tint));
    item.append(frame);
    return item;
}

const heading = (text: string): HTMLElement => el('h4', 'pn-group-title', text);

function skinSection(skins: Skin[]): HTMLElement {
    const box = el('section', 'pn-group');
    const list = el('ul', 'pn-cards');
    list.append(...skins.map(s => card(s.name, s.image, s.chromas, 'skin spotlights', s)));
    box.append(heading(`Skins · ${String(skins.length)}`), list);
    return box;
}

/** Only new chromas for skins that came out earlier; the chromas of new skins are on their own cards. */
function chromaSection(sets: ChromaSet[]): HTMLElement {
    const box = el('section', 'pn-group');
    const list = el('ul', 'pn-cards is-small');
    list.append(...sets.map(s => card(s.name, s.image, s.chromas, 'chromas')));
    box.append(heading(`New chromas · ${String(sets.length)}`), list);
    return box;
}

/** Emotes, icons and the like: every one, six to a row, with its name. */
function collectionSection({ label, items }: Collection): HTMLElement {
    const box = el('section', 'pn-group');
    const list = el('ul', 'pn-mini');
    for (const { name, image } of items) {
        const item = el('li', 'pn-mini-item');
        if (image) {
            const shot = el('img');
            shot.alt = '';
            shot.loading = 'lazy';
            shot.referrerPolicy = 'no-referrer';
            shot.src = image;
            item.append(shot);
        }
        item.append(el('span', 'pn-mini-name', name));
        list.append(item);
    }
    box.append(heading(`${label} · ${String(items.length)}`), list);
    return box;
}

function jumpBar(jumps: Notes['summary']['jumps'], jump: Jump): HTMLElement {
    const nav = el('nav', 'pn-jumps');
    nav.setAttribute('aria-label', 'Jump to a part of the notes');
    nav.append(el('span', 'pn-jumps-label', 'Jump to'));
    for (const j of jumps) {
        const b = el('button', 'pn-jump', j.label);
        b.type = 'button';
        b.addEventListener('click', () => {
            jump(j.anchor);
        });
        nav.append(b);
    }
    return nav;
}

/** What changed, right under the banner. For some products it holds every note, so nothing else is shown. */
export function glance(notes: Notes, jump: Jump): HTMLElement | undefined {
    const { jumps, groups, skins, chromas, collections, lines } = notes.summary;
    if (![jumps, groups, skins, chromas, collections, lines].some(part => part.length)) return undefined;
    const box = el('section', 'pn-summary');
    box.append(el('h3', 'pn-summary-title', 'Summary'));
    if (jumps.length) box.append(jumpBar(jumps, jump));
    if (skins.some(s => s.chromas.length) || chromas.length) {
        box.append(
            el(
                'p',
                'pn-fineprint',
                'Pictures open a YouTube search. Point at a colour dot to see its name and try it on the skin.'
            )
        );
    }
    if (groups.length) {
        const judged = groups.some(g =>
            [...g.changes, ...g.notes].some(c => ['buff', 'nerf', 'mixed'].includes(c.verdict))
        );
        box.append(
            el(
                'p',
                'pn-fineprint',
                `Point at a name or a highlighted line to read everything written about it, and click it to keep it open.${judged ? ' Buffed and nerfed are judged from the wording, so a few may be off.' : ''}`
            )
        );
    }
    box.append(...groups.map(groupBox));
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
