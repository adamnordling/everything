import { chromaColor } from './chroma';
import { classifyLine, verdictOf } from './classify';
import { LIST_MS, SETTLED_MS, getJson, isRecord, listOf, str } from './fetch';
import type { Change, Chroma, ChromaSet, Collection, Group, Notes, Product, Skin, Summary, Version } from './types';

const WIKI = 'https://wiki.leagueoflegends.com';
const WIKI_API = `${WIKI}/en-us/api.php`;
/** Parts of a patch page that are not notes. */
const SKIPPED =
    'script, style, .infobox, .toc, .navbox, .mw-editsection, .reference, .gallery, .thumb, .tabber, .mw-empty-elt';
const ALLOWED = new Set('H2 H3 H4 P UL OL LI DL DT DD B STRONG I EM BR SUP SUB TABLE THEAD TBODY TR TH TD'.split(' '));
/** Where the notes end on a patch page. */
const LAST_SECTION = /^(References|See_Also|Related)$/;
const MOST_SKINS = 24;

/** An address on the wiki, or undefined for anything else. */
function wikiUrl(raw: string | null): string | undefined {
    if (!raw) return undefined;
    try {
        const url = new URL(raw, WIKI);
        return url.origin === WIKI ? url.href : undefined;
    } catch {
        return undefined;
    }
}

/** The id a heading gets in the notes, so that the summary can jump to it. */
const anchorOf = (id: string): string => `pn-${id.replace(/[^\w-]/g, '_')}`;

/** Numbers the champions, items and runes in the order they are copied, so that the summary can find them. */
interface Count {
    entries: number;
}

/**
 * Copies only what is on the allowed list, with no attributes of the wiki's own, so that nothing in the page can
 * run. The one attribute it reads is `data-pn-id`, which this file puts on the entries it wants to jump to.
 */
function copyClean(node: Node, into: Node, count: Count): void {
    if (node.nodeType === Node.TEXT_NODE) {
        into.appendChild(document.createTextNode(node.textContent ?? ''));
        return;
    }
    if (!(node instanceof Element) || node.matches(SKIPPED)) return;
    const tag = node.tagName;
    if (tag === 'IMG') {
        const src = wikiUrl(node.getAttribute('src'));
        // Only the small icons beside champions, items and abilities
        const size = Number(node.getAttribute('width'));
        if (!src || !(size > 0 && size <= 64)) return;
        const icon = document.createElement('img');
        icon.className = 'pn-icon';
        icon.src = src;
        icon.alt = node.getAttribute('alt') ?? '';
        icon.loading = 'lazy';
        icon.referrerPolicy = 'no-referrer';
        into.appendChild(icon);
        return;
    }
    let target = into;
    if (tag === 'A') {
        const href = node.getAttribute('href');
        const url = href?.startsWith('#') ? undefined : wikiUrl(href);
        if (url) {
            const link = document.createElement('a');
            link.href = url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            into.appendChild(link);
            target = link;
        }
    } else if (ALLOWED.has(tag)) {
        const copy = document.createElement(tag.toLowerCase());
        const marked = node.getAttribute('data-pn-id');
        if (/^H[234]$/.test(tag) && node.id) copy.id = anchorOf(node.id);
        else if (tag === 'DT') copy.id = `pn-e-${String(count.entries++)}`;
        else if (tag === 'LI' && marked) copy.id = marked;
        into.appendChild(copy);
        target = copy;
    }
    // Anything else is left out, but the text and pictures inside it stay
    node.childNodes.forEach(child => {
        copyClean(child, target, count);
    });
}

/** Patch pages of the last three years, such as `V26.24`, newest first. */
async function wikiPatches(): Promise<Version[]> {
    const year = new Date().getFullYear() % 100;
    const pages = await Promise.all(
        [year, year - 1, year - 2].map(async y => {
            const query = `action=query&list=allpages&apprefix=V${String(y)}.&apfilterredir=nonredirects&aplimit=100`;
            const data = await getJson(`${WIKI_API}?${query}&format=json&origin=*`, LIST_MS);
            const listed = isRecord(data) && isRecord(data['query']) ? data['query']['allpages'] : undefined;
            return listOf(listed).map(page => (isRecord(page) ? str(page['title']) : ''));
        })
    );
    const found: { version: Version; order: number }[] = [];
    for (const title of pages.flat()) {
        const [, y, season, n] = /^V(\d{2})\.(?:S(\d+)\.)?(\d+)$/.exec(title) ?? [];
        if (!y || !n) continue;
        const label = season ? `${y}.S${season}.${n}` : `${y}.${String(Number(n))}`;
        // The season patches that open a year come before its numbered ones
        const order = Number(y) * 1000 + (season ? Number(n) : 100 + Number(n));
        found.push({ version: { id: title, label }, order });
    }
    return found.sort((a, b) => b.order - a.order).map(f => f.version);
}

const clean = (text: string | null): string => (text ?? '').replace(/\s+/g, ' ').trim();

/** A champion, item or rune with the lines written under its name. */
interface Draft {
    name: string;
    icon?: string;
    anchor: string;
    lines: string[];
}

/** The lines of a list that have no list inside them: the changes themselves. */
const leafLines = (part: Element): string[] =>
    [...part.querySelectorAll('li')]
        .filter(item => !item.querySelector('li'))
        .map(item => clean(item.textContent))
        .filter(Boolean);

/* ---------- ARAM and ARAM: Mayhem ---------- */

/** What the game-mode sections said, by section of the list. */
interface ModeGroup {
    label: string;
    anchor: string;
    entries: { name: string; id: string; lines: string[] }[];
    names: { name: string; id: string; verdict: 'added' | 'removed' }[];
    notes: string[];
}

interface ModeState {
    groups: Map<string, ModeGroup>;
    /** Bug fixes that are not about one named thing are only counted. */
    fixes: Map<string, { head: string; n: number }>;
    ids: number;
}

/** The text of a list item without the lists inside it. */
const ownText = (item: Element): string =>
    clean(
        [...item.childNodes]
            .filter(n => !(n instanceof Element && (n.tagName === 'UL' || n.tagName === 'OL')))
            .map(n => n.textContent ?? '')
            .join('')
    );

const childItems = (list: Element): Element[] => [...list.children].filter(c => c.tagName === 'LI');
const subList = (item: Element): Element | null => item.querySelector(':scope > ul, :scope > ol');
const isLeaf = (item: Element): boolean => !item.querySelector('li');
const isBugFix = (text: string): boolean => /bug ?fix|^fixed /i.test(text);

/** Marks an item so that the summary can jump to it. */
function mark(item: Element, state: ModeState): string {
    const id = `pn-a-${String(state.ids++)}`;
    item.setAttribute('data-pn-id', id);
    return id;
}

/**
 * Reads a list the way the wiki writes game-mode notes: a section holds named things, and a named thing holds the
 * lines that changed. Lists of what was added or removed hold only names.
 */
function readModeList(
    list: Element,
    section: string,
    head: string,
    anchor: string,
    state: ModeState,
    depth: number
): void {
    const group = (): ModeGroup => {
        const key = `${anchor}|${section}`;
        const found = state.groups.get(key) ?? {
            label: section ? `${head} · ${section}` : head,
            anchor,
            entries: [],
            names: [],
            notes: []
        };
        state.groups.set(key, found);
        return found;
    };
    const countFixes = (n: number): void => {
        state.fixes.set(anchor, { head, n: (state.fixes.get(anchor)?.n ?? 0) + n });
    };
    for (const item of childItems(list)) {
        const text = ownText(item);
        const sub = subList(item);
        if (!sub) {
            if (isBugFix(text)) countFixes(1);
            else if (text) group().notes.push(text);
            continue;
        }
        const kids = childItems(sub);
        if (isBugFix(text)) {
            countFixes(kids.length);
        } else if (/^(new|added|removed)\b|(has|have) been added/i.test(text)) {
            const verdict = /^removed\b/i.test(text) ? 'removed' : 'added';
            for (const kid of kids) {
                const inner = subList(kid);
                const tier = inner ? childItems(inner) : [];
                // A tier such as "Gold Augments" holds names; a named thing holds lines about itself
                const isName = (t: Element): boolean => isLeaf(t) && ownText(t).length <= 40 && !ownText(t).includes(':');
                const isTier = tier.length > 0 && tier.every(isName);
                for (const named of isTier ? tier : [kid]) {
                    group().names.push({ name: ownText(named), id: mark(named, state), verdict });
                }
            }
        } else if (kids.every(isLeaf)) {
            group().entries.push({ name: text, id: mark(item, state), lines: kids.map(ownText) });
        } else if (depth === 0) {
            // A section such as "Champions" or "Augments"
            readModeList(sub, text, head, anchor, state, 1);
        } else {
            // A named thing with a level more inside it: all the lines under it count
            const lines = [...sub.querySelectorAll('li')].filter(isLeaf).map(ownText);
            group().entries.push({ name: text, id: mark(item, state), lines });
        }
    }
}

/** Turns what was read from the game-mode sections into groups of the summary. */
function modeGroups(state: ModeState): Group[] {
    const out: Group[] = [];
    for (const g of state.groups.values()) {
        const changes: Change[] = [
            ...g.entries.map(e => ({ name: e.name, anchor: e.id, ...verdictOf(e.lines) })),
            ...g.names.map(n => ({ name: n.name, anchor: n.id, verdict: n.verdict, hint: '' }))
        ];
        const notes = g.notes.map(text => ({ text, verdict: classifyLine(text) }));
        if (changes.length || notes.length) out.push({ label: g.label, anchor: g.anchor, changes, notes });
    }
    for (const [anchor, { head, n }] of state.fixes) {
        const text = `${String(n)} bug ${n === 1 ? 'fix' : 'fixes'}`;
        out.push({ label: `${head} · Bug fixes`, anchor, changes: [], notes: [{ text, verdict: 'fix' }] });
    }
    return out;
}

/* ---------- New cosmetics ---------- */

interface SkinDraft {
    champion: string;
    skin: string;
    price?: string;
}

interface ChromaDraft {
    champion: string;
    skin: string;
    chromas: string[];
}

interface Cosmetics {
    /** The sentence before the list being read, such as "The following Emotes have been added:". */
    intro: string;
    skins: SkinDraft[];
    chromas: ChromaDraft[];
    collections: Map<string, Collection['items']>;
}

/** The wiki keeps a splash picture of each skin under a name made from the champion and the skin. */
const skinFile = ({ champion, skin }: { champion: string; skin: string }): string =>
    `File:${champion.replace(/ /g, '_')}_${skin.replace(/[^A-Za-z0-9]/g, '')}Skin.jpg`;

/** Reads one part of the "New Cosmetics" section: a sentence says what the list after it holds. */
function readCosmetics(part: Element, into: Cosmetics): void {
    if (part.tagName === 'P') {
        into.intro = clean(part.textContent);
        return;
    }
    if (part.tagName !== 'UL' && part.tagName !== 'OL') return;
    const label = /^The following (.+?) (?:have|has|will)\b/i.exec(into.intro)?.[1] ?? 'Other';
    const kept = label.charAt(0).toUpperCase() + label.slice(1);
    const gallery = [...part.querySelectorAll('li.gallerybox')];
    if (gallery.length) {
        const items = gallery.map(item => {
            const image = wikiUrl(item.querySelector('img')?.getAttribute('src') ?? null);
            const name = clean(item.querySelector('.gallerytext')?.textContent ?? item.textContent);
            return { name, ...(image ? { image } : {}) };
        });
        into.collections.set(kept, [...(into.collections.get(kept) ?? []), ...items]);
        return;
    }
    const isSkin = /skin/i.test(label) && !/ward/i.test(label);
    for (const item of childItems(part)) {
        const icon = item.querySelector('.skin-icon[data-skin][data-champion]');
        const champion = icon?.getAttribute('data-champion') ?? '';
        const skin = icon?.getAttribute('data-skin') ?? '';
        if (/chroma/i.test(label) && champion && skin) {
            const names = clean(item.textContent).split(/Chromas:/i)[1] ?? '';
            into.chromas.push({ champion, skin, chromas: names.split(',').map(clean).filter(Boolean) });
        } else if (isSkin && champion && skin) {
            const rp = item.querySelector('[data-rp]')?.getAttribute('data-rp');
            const note = /\(([^)]*[A-Za-z][^)]*)\)\s*$/.exec(clean(item.textContent))?.[1];
            const price = rp ? `${rp} RP` : /distributed/i.test(into.intro) ? 'Ranked reward' : note;
            into.skins.push({ champion, skin, ...(price ? { price } : {}) });
        } else {
            const name = clean(item.textContent);
            if (name) into.collections.set(kept, [...(into.collections.get(kept) ?? []), { name }]);
        }
    }
}

/** Splash pictures for the skins, by file title. Pictures are a bonus: a failure only leaves them out. */
async function skinPictures(skins: { champion: string; skin: string }[]): Promise<Map<string, string>> {
    const pictures = new Map<string, string>();
    const files = [...new Set(skins.map(skinFile))];
    if (!files.length) return pictures;
    try {
        const titles = encodeURIComponent(files.join('|'));
        const query = `action=query&prop=imageinfo&iiprop=url&iiurlwidth=420&formatversion=2&titles=${titles}`;
        const data = await getJson(`${WIKI_API}?${query}&format=json&origin=*`, SETTLED_MS);
        const pages = isRecord(data) && isRecord(data['query']) ? listOf(data['query']['pages']) : [];
        for (const page of pages) {
            if (!isRecord(page) || page['missing'] === true) continue;
            const info = listOf(page['imageinfo'])[0];
            const url = isRecord(info) ? wikiUrl(str(info['thumburl']) || null) : undefined;
            // The wiki answers with spaces where the question had underscores
            if (url) pictures.set(str(page['title']).replace(/ /g, '_'), url);
        }
    } catch {
        // No pictures this time
    }
    return pictures;
}

const cosmeticsPage = (champion: string): string =>
    `${WIKI}/en-us/${encodeURIComponent(champion.replace(/ /g, '_'))}/Cosmetics`;

export const leagueOfLegends: Product = {
    id: 'league-of-legends',
    name: 'League of Legends',
    section: 'games',
    hue: 42,
    versions: wikiPatches,
    async notes(version, newest): Promise<Notes> {
        const query = `action=parse&page=${encodeURIComponent(version.id)}&prop=text&formatversion=2`;
        const flags = 'disablelimitreport=1&disableeditsection=1&disabletoc=1&format=json&origin=*';
        const data = await getJson(`${WIKI_API}?${query}&${flags}`, newest ? LIST_MS : SETTLED_MS);
        const html = isRecord(data) && isRecord(data['parse']) ? str(data['parse']['text']) : '';
        if (!html) throw new Error('The wiki has no page for this patch');
        // A parsed document runs no scripts and loads no pictures
        const page = new DOMParser().parseFromString(html, 'text/html');
        const root = page.querySelector('.mw-parser-output') ?? page.body;

        const body = document.createDocumentFragment();
        const count: Count = { entries: 0 };
        const jumps: Summary['jumps'] = [];
        /** Champions, items and runes by heading, with what was written under each. */
        const sections = new Map<string, { label: string; drafts: Draft[] }>();
        /** Plain changes by heading, for the parts that do not name champions. */
        const lineCounts = new Map<string, number>();
        const mode: ModeState = { groups: new Map(), fixes: new Map(), ids: 0 };
        const cosmetics: Cosmetics = { intro: '', skins: [], chromas: [], collections: new Map() };
        let h2 = '';
        let h3 = '';
        let anchor = '';
        let modeTitle = '';
        let subsection = '';
        let inCosmetics = false;
        let last: Draft | undefined;

        for (const part of root.children) {
            const heading = part.matches('h2, h3') ? part : part.querySelector('h2, h3');
            if (heading && LAST_SECTION.test(heading.id)) break;
            if (heading) {
                const label = clean(heading.textContent);
                const isTop = heading.tagName === 'H2';
                anchor = anchorOf(heading.id);
                last = undefined;
                subsection = '';
                if (isTop) {
                    h2 = label;
                    h3 = '';
                    inCosmetics = /new cosmetics/i.test(label);
                } else {
                    h3 = label;
                }
                modeTitle = !inCosmetics && !isTop && /^ARAM\b/i.test(label) ? label : '';
                // The cosmetics are in the summary, so their section is not repeated. The patch's own title and
                // each day of hotfixes are not worth a button
                if (inCosmetics) continue;
                if (!(isTop && /^League of Legends/.test(label)) && !(!isTop && /hotfix/i.test(h2))) {
                    jumps.push({ label, anchor });
                }
            } else if (inCosmetics) {
                readCosmetics(part, cosmetics);
                continue;
            } else if (modeTitle) {
                if (part.tagName === 'DL') subsection = clean(part.textContent);
                else if (part.tagName === 'UL' || part.tagName === 'OL') {
                    // Under a plain heading such as "Mode-specific balancing" the top items are the named things
                    readModeList(part, subsection, modeTitle, anchor, mode, subsection ? 1 : 0);
                }
            } else if (part.tagName === 'DL') {
                const first = count.entries;
                const section = sections.get(anchor) ?? { label: h3 || h2, drafts: [] };
                sections.set(anchor, section);
                for (const [i, dt] of [...part.querySelectorAll('dt')].entries()) {
                    const name = clean(dt.textContent);
                    if (!name) continue;
                    const icon = wikiUrl(dt.querySelector('img')?.getAttribute('src') ?? null);
                    last = { name, anchor: `pn-e-${String(first + i)}`, lines: [], ...(icon ? { icon } : {}) };
                    section.drafts.push(last);
                }
            } else if (part.tagName === 'UL' || part.tagName === 'OL') {
                const lines = leafLines(part);
                if (last) last.lines.push(...lines);
                else lineCounts.set(anchor, (lineCounts.get(anchor) ?? 0) + lines.length);
            }
            copyClean(part, body, count);
        }

        const groups: Group[] = [];
        for (const [groupAnchor, { label, drafts }] of sections) {
            if (!drafts.length) continue;
            const changes: Change[] = drafts.map(d => ({
                name: d.name,
                anchor: d.anchor,
                ...(d.icon ? { icon: d.icon } : {}),
                ...verdictOf(d.lines)
            }));
            groups.push({ label, anchor: groupAnchor, changes, notes: [] });
        }
        const inModes = modeGroups(mode);
        groups.push(...inModes);
        const counted = jumps.map(jump => {
            const modeCount = inModes
                .filter(g => g.anchor === jump.anchor)
                .reduce((sum, g) => sum + g.changes.length + g.notes.length, 0);
            const n = sections.get(jump.anchor)?.drafts.length ?? (modeCount || lineCounts.get(jump.anchor) || 0);
            return n ? { ...jump, count: n } : jump;
        });

        const wanted = [...cosmetics.skins.slice(0, MOST_SKINS), ...cosmetics.chromas.slice(0, MOST_SKINS)];
        const pictures = await skinPictures(wanted);
        const pictureOf = (s: { champion: string; skin: string }): string | undefined => pictures.get(skinFile(s));
        const skins: Skin[] = cosmetics.skins.slice(0, MOST_SKINS).map(s => {
            const image = pictureOf(s);
            return {
                name: `${s.skin} ${s.champion}`,
                ...(s.price ? { price: s.price } : {}),
                ...(image ? { image } : {}),
                link: cosmeticsPage(s.champion)
            };
        });
        const chromas: ChromaSet[] = cosmetics.chromas.slice(0, MOST_SKINS).map(s => {
            const image = pictureOf(s);
            const list: Chroma[] = s.chromas.map(name => ({ name, color: chromaColor(name) }));
            return {
                name: `${s.skin} ${s.champion}`,
                ...(image ? { image } : {}),
                link: cosmeticsPage(s.champion),
                chromas: list
            };
        });
        const collections: Collection[] = [...cosmetics.collections].map(([label, items]) => ({ label, items }));

        const rows = [...page.querySelectorAll('.infobox-data-row')];
        const date = rows
            .find(row => row.querySelector('.infobox-data-label')?.textContent.includes('Release Date'))
            ?.querySelector('.infobox-data-value')
            ?.textContent.trim();
        const highlights = [...page.querySelectorAll('.infobox-section li')]
            .map(item => clean(item.textContent))
            .filter(Boolean)
            .slice(0, 4);
        const banner = page.querySelector('.infobox-gallery img[src*="Patch_Highlights"]');
        const image = wikiUrl(banner?.getAttribute('src') ?? null);
        return {
            title: `Patch ${version.label}`,
            ...(date ? { date } : {}),
            headlines: highlights,
            summary: { jumps: counted, lines: [], groups, skins, chromas, collections },
            ...(image ? { image } : {}),
            body,
            link: { label: 'the League of Legends Wiki', url: `${WIKI}/en-us/${encodeURIComponent(version.id)}` }
        };
    }
};
