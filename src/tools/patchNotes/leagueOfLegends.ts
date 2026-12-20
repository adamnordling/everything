import { verdictOf } from './classify';
import { LIST_MS, SETTLED_MS, getJson, isRecord, listOf, str } from './fetch';
import type { Change, Group, Notes, Product, Skin, Summary, Version } from './types';

const WIKI = 'https://wiki.leagueoflegends.com';
const WIKI_API = `${WIKI}/en-us/api.php`;
/** Parts of a patch page that are not notes. */
const SKIPPED =
    'script, style, .infobox, .toc, .navbox, .mw-editsection, .reference, .gallery, .thumb, .tabber, .mw-empty-elt';
const ALLOWED = new Set('H2 H3 H4 P UL OL LI DL DT DD B STRONG I EM BR SUP SUB TABLE THEAD TBODY TR TH TD'.split(' '));
/** Where the notes end on a patch page. */
const LAST_SECTION = /^(References|See_Also|Related)$/;
/** Headings whose lists are new skins and chromas. */
const COSMETICS = /cosmetic|skin|chroma/i;
const MOST_SKINS = 12;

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

/** Copies only what is on the allowed list, with no attributes of the wiki's own, so that nothing in the page can run. */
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
        if (/^H[234]$/.test(tag) && node.id) copy.id = anchorOf(node.id);
        if (tag === 'DT') copy.id = `pn-e-${String(count.entries++)}`;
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

/** A champion, item or rune with the lines written under its name. */
interface Draft {
    name: string;
    icon?: string;
    anchor: string;
    lines: string[];
}

interface SkinDraft {
    champion: string;
    skin: string;
    rp?: string;
}

/** The lines of a list that have no list inside them: the changes themselves. */
const leafLines = (part: Element): string[] =>
    [...part.querySelectorAll('li')]
        .filter(item => !item.querySelector('li'))
        .map(item => item.textContent.replace(/\s+/g, ' ').trim())
        .filter(Boolean);

function collectSkins(part: Element, into: SkinDraft[]): void {
    for (const icon of part.querySelectorAll('.skin-icon[data-skin][data-champion]')) {
        const champion = icon.getAttribute('data-champion') ?? '';
        const skin = icon.getAttribute('data-skin') ?? '';
        if (!champion || !skin || into.some(s => s.champion === champion && s.skin === skin)) continue;
        const rp = icon.closest('li')?.querySelector('[data-rp]')?.getAttribute('data-rp');
        into.push({ champion, skin, ...(rp ? { rp } : {}) });
    }
}

/** The wiki keeps a splash picture of each skin under a name made from the champion and the skin. */
const skinFile = ({ champion, skin }: SkinDraft): string =>
    `File:${champion.replace(/ /g, '_')}_${skin.replace(/[^A-Za-z0-9]/g, '')}Skin.jpg`;

/** Small pictures for the skins, by file title. Pictures are a bonus: a failure only leaves them out. */
async function skinPictures(skins: SkinDraft[]): Promise<Map<string, string>> {
    const pictures = new Map<string, string>();
    if (!skins.length) return pictures;
    try {
        const titles = encodeURIComponent(skins.map(skinFile).join('|'));
        const query = `action=query&prop=imageinfo&iiprop=url&iiurlwidth=200&formatversion=2&titles=${titles}`;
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
        const skinDrafts: SkinDraft[] = [];
        let h2 = '';
        let h3 = '';
        let anchor = '';
        let last: Draft | undefined;

        for (const part of root.children) {
            const heading = part.matches('h2, h3') ? part : part.querySelector('h2, h3');
            if (heading && LAST_SECTION.test(heading.id)) break;
            if (heading) {
                const label = heading.textContent.trim();
                const isTop = heading.tagName === 'H2';
                anchor = anchorOf(heading.id);
                last = undefined;
                if (isTop) {
                    h2 = label;
                    h3 = '';
                } else {
                    h3 = label;
                }
                // The patch's own title and each day of hotfixes are not worth a button
                if (!(isTop && /^League of Legends/.test(label)) && !(!isTop && /hotfix/i.test(h2))) {
                    jumps.push({ label, anchor });
                }
            } else if (part.tagName === 'DL') {
                const first = count.entries;
                const section = sections.get(anchor) ?? { label: h3 || h2, drafts: [] };
                sections.set(anchor, section);
                for (const [i, dt] of [...part.querySelectorAll('dt')].entries()) {
                    const name = dt.textContent.replace(/\s+/g, ' ').trim();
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
            if (COSMETICS.test(`${h2} ${h3}`)) collectSkins(part, skinDrafts);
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
            groups.push({ label, anchor: groupAnchor, changes });
        }
        const counted = jumps.map(jump => {
            const n = sections.get(jump.anchor)?.drafts.length ?? lineCounts.get(jump.anchor) ?? 0;
            return n ? { ...jump, count: n } : jump;
        });

        const chosen = skinDrafts.slice(0, MOST_SKINS);
        const pictures = await skinPictures(chosen);
        const skins: Skin[] = chosen.map(s => {
            const image = pictures.get(skinFile(s));
            return {
                name: `${s.skin} ${s.champion}`,
                ...(s.rp ? { rp: `${s.rp} RP` } : {}),
                ...(image ? { image } : {}),
                link: `${WIKI}/en-us/${encodeURIComponent(s.champion.replace(/ /g, '_'))}/Cosmetics`
            };
        });

        const rows = [...page.querySelectorAll('.infobox-data-row')];
        const date = rows
            .find(row => row.querySelector('.infobox-data-label')?.textContent.includes('Release Date'))
            ?.querySelector('.infobox-data-value')
            ?.textContent.trim();
        const highlights = [...page.querySelectorAll('.infobox-section li')]
            .map(item => item.textContent.replace(/\s+/g, ' ').trim())
            .filter(Boolean)
            .slice(0, 4);
        const banner = page.querySelector('.infobox-gallery img[src*="Patch_Highlights"]');
        const image = wikiUrl(banner?.getAttribute('src') ?? null);
        return {
            title: `Patch ${version.label}`,
            ...(date ? { date } : {}),
            headlines: highlights,
            summary: { jumps: counted, lines: [], groups, skins },
            ...(image ? { image } : {}),
            body,
            link: { label: 'the League of Legends Wiki', url: `${WIKI}/en-us/${encodeURIComponent(version.id)}` }
        };
    }
};
