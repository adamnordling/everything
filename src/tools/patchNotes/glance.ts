import { el } from '../../core/dom';
import type { Change, Group, Notes, Skin, Verdict } from './types';

type Jump = (anchor: string) => void;

const LANES: { verdict: Verdict; label: string }[] = [
    { verdict: 'buff', label: 'Buffed' },
    { verdict: 'nerf', label: 'Nerfed' },
    { verdict: 'mixed', label: 'Mixed' },
    { verdict: 'adjust', label: 'Changed' },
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

/** One heading's champions, items or runes, sorted into buffed, nerfed and the rest. */
function groupBox(group: Group, jump: Jump): HTMLElement {
    const box = el('section', 'pn-group');
    const head = el('div', 'pn-group-head');
    head.append(
        button('pn-group-title', group.label, group.anchor, jump),
        el('span', 'pn-group-count', `${String(group.changes.length)} changed`)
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
    return box;
}

/** New skins as small cards that show how each one looks. */
function skinStrip(skins: Skin[]): HTMLElement {
    const box = el('section', 'pn-skins');
    const list = el('ul', 'pn-skin-list');
    for (const skin of skins) {
        const card = el('li');
        const link = el('a', 'pn-skin');
        link.href = skin.link;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        if (skin.image) {
            const picture = el('img', 'pn-skin-image');
            picture.alt = '';
            picture.loading = 'lazy';
            picture.referrerPolicy = 'no-referrer';
            picture.addEventListener('error', () => {
                picture.remove();
            });
            picture.src = skin.image;
            link.append(picture);
        }
        link.append(el('span', 'pn-skin-name', skin.name));
        if (skin.rp) link.append(el('span', 'pn-skin-rp', skin.rp));
        card.append(link);
        list.append(card);
    }
    box.append(el('h4', 'pn-group-title', `New skins · ${String(skins.length)}`), list);
    return box;
}

/** What changed, right under the banner: where to jump, who was buffed or nerfed, new skins and key lines. */
export function glance(notes: Notes, jump: Jump): HTMLElement | undefined {
    const { jumps, groups, skins, lines } = notes.summary;
    if (!jumps.length && !groups.length && !skins.length && !lines.length) return undefined;
    const box = el('section', 'pn-summary');
    box.append(el('h3', 'pn-summary-title', 'At a glance'));
    if (jumps.length) {
        const nav = el('nav', 'pn-jumps');
        nav.setAttribute('aria-label', 'Jump to a part of the notes');
        nav.append(
            el('span', 'pn-jumps-label', 'Jump to'),
            ...jumps.map(j =>
                button('pn-jump', j.count ? `${j.label} · ${String(j.count)}` : j.label, j.anchor, jump)
            )
        );
        box.append(nav);
    }
    box.append(...groups.map(group => groupBox(group, jump)));
    if (skins.length) box.append(skinStrip(skins));
    if (lines.length) {
        const list = el('dl', 'pn-summary-list');
        for (const { label, text } of lines) list.append(el('dt', undefined, label), el('dd', undefined, text));
        box.append(list);
    }
    if (groups.length) {
        box.append(
            el(
                'p',
                'pn-fineprint',
                'Buffed and nerfed are judged from the wording of each line, so a few may be off. Hover a name to see the line behind it.'
            )
        );
    }
    return box;
}
