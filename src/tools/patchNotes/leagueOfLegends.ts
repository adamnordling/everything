import { chromaColor } from './chroma';
import { classifyLine, verdictOf } from './classify';
import { LIST_MS, SETTLED_MS, getJson, getLater, isRecord, listOf, str } from './fetch';
import type {
    Change,
    Chroma,
    ChromaSet,
    Collection,
    Group,
    Note,
    Notes,
    Product,
    Skin,
    Verdict,
    Version
} from './types';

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

/** Copies only what is on the allowed list, with no attributes of the wiki's own, so that nothing in the page can run. */
function copyClean(node: Node, into: Node): void {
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
        icon.alt = node.getAttribute('alt') ?? '';
        icon.loading = 'lazy';
        icon.referrerPolicy = 'no-referrer';
        // Last: some browsers start on it at once, and most of these icons are never shown
        icon.src = src;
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
        target = into.appendChild(document.createElement(tag.toLowerCase()));
    }
    // Anything else is left out, but the text and pictures inside it stay
    node.childNodes.forEach(child => {
        copyClean(child, target);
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

/* ---------- Reading the notes ---------- */

const clean = (text: string | null): string => (text ?? '').replace(/\s+/g, ' ').trim();
const isList = (node: Node): node is HTMLUListElement | HTMLOListElement =>
    node instanceof Element && (node.tagName === 'UL' || node.tagName === 'OL');
const childItems = (list: Element): Element[] => [...list.children].filter(c => c.tagName === 'LI');
const subList = (item: Element): Element | null => item.querySelector(':scope > ul, :scope > ol');
const isLeaf = (item: Element): boolean => !item.querySelector('li');
const isBugFix = (text: string): boolean => /bug ?fix|^fixed /i.test(text);

/** The text of a list item without the lists inside it. */
const ownText = (item: Element): string =>
    clean(
        [...item.childNodes]
            .filter(n => !isList(n))
            .map(n => n.textContent ?? '')
            .join('')
    );

/** The lines of a list that have no list inside them: the changes themselves. */
const leafLines = (part: Element): string[] =>
    [...part.querySelectorAll('li')]
        .filter(isLeaf)
        .map(item => clean(item.textContent))
        .filter(Boolean);

const hasContent = (fragment: DocumentFragment): boolean =>
    Boolean(fragment.textContent.trim()) || fragment.querySelector('img') !== null;

/** What an item says itself, with its pictures and bold text, but not the lists inside it. */
function copyOwn(item: Element): DocumentFragment {
    const out = document.createDocumentFragment();
    item.childNodes.forEach(n => {
        if (!isList(n)) copyClean(n, out);
    });
    return out;
}

/** The lists inside an item, which hold the lines about it. */
function copyNested(item: Element): DocumentFragment {
    const out = document.createDocumentFragment();
    item.childNodes.forEach(n => {
        if (isList(n)) copyClean(n, out);
    });
    return out;
}

/** A champion, item, rune or augment with everything written under its name. */
interface Draft {
    name: string;
    icon?: string;
    lines: string[];
    detail: DocumentFragment;
    /** Set for things that were only added or removed; the rest are judged from their lines. */
    verdict?: Verdict;
}

/** The notes under one heading. */
interface Section {
    label: string;
    drafts: Draft[];
    notes: Note[];
    /** Bug fixes that are not about one named thing are gathered into one note. */
    fixes: Element[];
}

/** A note from a list item: its own words, and the lines under it for the hover. */
function noteOfItem(item: Element): Note {
    const nested = copyNested(item);
    const text = ownText(item);
    return {
        text,
        line: copyOwn(item),
        verdict: subList(item) ? verdictOf(leafLines(item)) : classifyLine(text),
        ...(hasContent(nested) ? { detail: nested } : {})
    };
}

/** A note from a paragraph or any other part that is not a list. */
function noteOfPart(part: Element): Note {
    const line = document.createDocumentFragment();
    copyClean(part, line);
    return { text: clean(part.textContent), line, verdict: classifyLine(clean(part.textContent)) };
}

const iconOf = (item: Element): string | undefined => copyOwn(item).querySelector('img')?.src;

/**
 * Reads a list the way the wiki writes game-mode notes: a section holds named things, and a named thing holds the
 * lines that changed. Lists of what was added or removed hold only names.
 */
function readModeList(list: Element, sub: string, depth: number, get: (sub: string) => Section): void {
    for (const item of childItems(list)) {
        const text = ownText(item);
        const inner = subList(item);
        if (!inner) {
            if (isBugFix(text)) get(sub).fixes.push(item);
            else if (text) get(sub).notes.push(noteOfItem(item));
            continue;
        }
        const kids = childItems(inner);
        const icon = iconOf(item);
        const named = icon ? { icon } : {};
        if (isBugFix(text)) {
            get(sub).fixes.push(...kids);
        } else if (/^(new|added|removed)\b|(has|have) been added/i.test(text)) {
            const verdict = /^removed\b/i.test(text) ? 'removed' : 'added';
            const isName = (t: Element): boolean => isLeaf(t) && ownText(t).length <= 40 && !ownText(t).includes(':');
            for (const kid of kids) {
                const below = subList(kid);
                const tier = below ? childItems(below) : [];
                // A tier such as "Gold Augments" holds names; a named thing holds lines about itself
                for (const thing of tier.length > 0 && tier.every(isName) ? tier : [kid]) {
                    const picture = iconOf(thing);
                    get(sub).drafts.push({
                        name: ownText(thing),
                        lines: [],
                        verdict,
                        detail: copyNested(thing),
                        ...(picture ? { icon: picture } : {})
                    });
                }
            }
        } else if (kids.every(isLeaf)) {
            get(sub).drafts.push({ name: text, lines: kids.map(ownText), detail: copyNested(item), ...named });
        } else if (depth === 0) {
            // A section such as "Champions" or "Augments"
            readModeList(inner, text, 1, get);
        } else {
            // A named thing with a level more inside it: all the lines under it count
            get(sub).drafts.push({ name: text, lines: leafLines(item), detail: copyNested(item), ...named });
        }
    }
}

/** One note for all the loose bug fixes of a section, with every one of them to read on hover. */
function fixNote(fixes: Element[]): Note {
    const list = document.createElement('ul');
    for (const fix of fixes) {
        const item = document.createElement('li');
        item.append(copyOwn(fix));
        const nested = copyNested(fix);
        if (hasContent(nested)) item.append(nested);
        list.append(item);
    }
    const detail = document.createDocumentFragment();
    detail.append(list);
    const text = `${String(fixes.length)} bug ${fixes.length === 1 ? 'fix' : 'fixes'}`;
    const line = document.createDocumentFragment();
    line.append(text);
    return { text, line, verdict: 'fix', detail };
}

function toGroup(section: Section): Group[] {
    const changes: Change[] = section.drafts.map(d => ({
        name: d.name,
        ...(d.icon ? { icon: d.icon } : {}),
        verdict: d.verdict ?? verdictOf(d.lines),
        ...(hasContent(d.detail) ? { detail: d.detail } : {})
    }));
    const notes = section.fixes.length ? [...section.notes, fixNote(section.fixes)] : section.notes;
    return changes.length || notes.length ? [{ label: section.label, changes, notes }] : [];
}

/* ---------- New cosmetics ---------- */

interface SkinDraft {
    champion: string;
    skin: string;
    rp?: string;
    note?: string;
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
    if (!isList(part)) return;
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
            const earned = /distributed/i.test(into.intro) ? 'Ranked reward' : note;
            into.skins.push({ champion, skin, ...(rp ? { rp } : {}), ...(!rp && earned ? { note: earned } : {}) });
        } else {
            const name = clean(item.textContent);
            if (name) into.collections.set(kept, [...(into.collections.get(kept) ?? []), { name }]);
        }
    }
}

/** Splash pictures for the skins, by file title. Pictures are a bonus: the notes never wait for them. */
async function skinPictures(skins: { champion: string; skin: string }[]): Promise<Map<string, string>> {
    const pictures = new Map<string, string>();
    const files = [...new Set(skins.map(skinFile))];
    if (!files.length) return pictures;
    try {
        const titles = encodeURIComponent(files.join('|'));
        const query = `action=query&prop=imageinfo&iiprop=url&iiurlwidth=420&formatversion=2&titles=${titles}`;
        const answer = await getLater(`${WIKI_API}?${query}&format=json&origin=*`, SETTLED_MS);
        const data = JSON.parse(answer ?? 'null') as unknown;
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

        /** Everything the patch says, by heading, in the order of the page. */
        const sections = new Map<string, Section>();
        const cosmetics: Cosmetics = { intro: '', skins: [], chromas: [], collections: new Map() };
        let headings = 0;
        let key = '0';
        let label = 'Overview';
        let modeTitle = '';
        let subsection = '';
        let inCosmetics = false;
        let last: Draft | undefined;
        const get = (id: string, name: string): Section => {
            const found = sections.get(id) ?? { label: name, drafts: [], notes: [], fixes: [] };
            sections.set(id, found);
            return found;
        };

        for (const part of root.children) {
            const heading = part.matches('h2, h3') ? part : part.querySelector('h2, h3');
            if (heading && LAST_SECTION.test(heading.id)) break;
            if (heading) {
                const name = clean(heading.textContent);
                const isTop = heading.tagName === 'H2';
                headings++;
                key = String(headings);
                last = undefined;
                subsection = '';
                if (isTop) inCosmetics = /new cosmetics/i.test(name);
                // The patch's own title holds its introduction
                label = isTop && /^League of Legends/.test(name) ? 'Overview' : name;
                modeTitle = !inCosmetics && !isTop && /^ARAM\b/i.test(name) ? name : '';
            } else if (inCosmetics) {
                readCosmetics(part, cosmetics);
            } else if (modeTitle) {
                const sub = (name: string): Section =>
                    get(`${key}|${name}`, name ? `${modeTitle} · ${name}` : modeTitle);
                if (part.tagName === 'DL') subsection = clean(part.textContent);
                // Under a plain heading such as "Mode-specific balancing" the top items are the named things
                else if (isList(part)) readModeList(part, subsection, subsection ? 1 : 0, sub);
                else if (clean(part.textContent)) sub(subsection).notes.push(noteOfPart(part));
            } else if (part.tagName === 'DL') {
                for (const dt of part.querySelectorAll('dt')) {
                    const name = clean(dt.textContent);
                    if (!name) continue;
                    const icon = wikiUrl(dt.querySelector('img')?.getAttribute('src') ?? null);
                    last = { name, lines: [], detail: document.createDocumentFragment(), ...(icon ? { icon } : {}) };
                    get(key, label).drafts.push(last);
                }
            } else if (last) {
                // What is written under a name belongs to it
                last.lines.push(...leafLines(part));
                copyClean(part, last.detail);
            } else if (isList(part)) {
                get(key, label).notes.push(...childItems(part).map(noteOfItem));
            } else if (clean(part.textContent)) {
                get(key, label).notes.push(noteOfPart(part));
            }
        }

        const groups = [...sections.values()].flatMap(toGroup);

        const wanted = [...cosmetics.skins.slice(0, MOST_SKINS), ...cosmetics.chromas.slice(0, MOST_SKINS)];
        const pictures = await skinPictures(wanted);
        const pictureOf = (s: { champion: string; skin: string }): string | undefined => pictures.get(skinFile(s));
        const chromasOf = (s: ChromaDraft): Chroma[] => s.chromas.map(name => ({ name, color: chromaColor(name) }));
        const isSame = (a: { champion: string; skin: string }, b: { champion: string; skin: string }): boolean =>
            a.champion === b.champion && a.skin === b.skin;
        // The chromas of a new skin sit on its card; only chromas for older skins get cards of their own
        const skins: Skin[] = cosmetics.skins.slice(0, MOST_SKINS).map(s => {
            const image = pictureOf(s);
            const set = cosmetics.chromas.find(c => isSame(c, s));
            return {
                name: `${s.skin} ${s.champion}`,
                ...(s.rp ? { rp: s.rp } : {}),
                ...(s.note ? { note: s.note } : {}),
                ...(image ? { image } : {}),
                chromas: set ? chromasOf(set) : []
            };
        });
        const chromas: ChromaSet[] = cosmetics.chromas
            .filter(c => !cosmetics.skins.some(s => isSame(c, s)))
            .slice(0, MOST_SKINS)
            .map(s => {
                const image = pictureOf(s);
                return {
                    name: `${s.skin} ${s.champion}`,
                    ...(image ? { image } : {}),
                    chromas: chromasOf(s)
                };
            });
        const collections: Collection[] = [...cosmetics.collections].map(([name, items]) => ({ label: name, items }));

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
            // The summary holds every note, so there is no second copy of the text below it
            summary: { lines: [], groups, skins, chromas, collections },
            ...(image ? { image } : {}),
            link: { label: 'the League of Legends Wiki', url: `${WIKI}/en-us/${encodeURIComponent(version.id)}` }
        };
    }
};
