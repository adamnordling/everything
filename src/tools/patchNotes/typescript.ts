import { renderMarkdown } from '../fileViewer/markdown';
import { LIST_MS, SETTLED_MS, getJson, getText, isRecord, listOf, str } from './fetch';
import type { Notes, Product, Summary, Version } from './types';

const TS_DOCS = 'https://raw.githubusercontent.com/microsoft/TypeScript-Website/v2/packages/documentation/copy/en';
const TS_LIST =
    'https://api.github.com/repos/microsoft/TypeScript-Website/contents/packages/documentation/copy/en/release-notes';
const TS_BLOG = 'https://devblogs.microsoft.com/typescript/wp-json/wp/v2/posts';
const TS_RELEASES = 'https://api.github.com/repos/microsoft/TypeScript/releases?per_page=100';

interface TsRelease {
    body: string;
    url: string;
    /** The first patch of the minor version that the list reaches. */
    date: string;
}

interface TsIndex {
    /** Minor versions that have a full write-up in the documentation. */
    written: Set<string>;
    /** What GitHub says about each minor version, for those the documentation has not caught up with. */
    releases: Map<string, TsRelease>;
}

async function tsIndex(): Promise<TsIndex> {
    const [files, releases] = await Promise.all([getJson(TS_LIST, LIST_MS), getJson(TS_RELEASES, LIST_MS)]);
    const written = new Set<string>();
    for (const file of listOf(files)) {
        const minor = isRecord(file) ? /^TypeScript (\d+\.\d+)\.md$/.exec(str(file['name']))?.[1] : undefined;
        if (minor) written.add(minor);
    }
    const found = new Map<string, TsRelease>();
    for (const release of listOf(releases)) {
        if (!isRecord(release) || release['prerelease'] === true) continue;
        const minor = /^v(\d+\.\d+)\.\d+$/.exec(str(release['tag_name']))?.[1];
        if (!minor) continue;
        const date = str(release['published_at']).slice(0, 10);
        const before = found.get(minor);
        // The list is newest first, so the last patch seen for a minor is its oldest
        found.set(minor, {
            body: str(release['body']),
            url: str(release['html_url']),
            date: date || before?.date || ''
        });
    }
    return { written, releases: found };
}

/** Newest first, comparing dotted numbers part by part. */
const byNewest = (a: Version, b: Version): number => {
    const x = a.id.split('.').map(Number);
    const y = b.id.split('.').map(Number);
    return (y[0] ?? 0) - (x[0] ?? 0) || (y[1] ?? 0) - (x[1] ?? 0);
};

/** One `##` part of a write-up. */
interface Part {
    title: string;
    nodes: Node[];
}

/** Cuts a write-up at its second-level headings; text before the first heading is left out. */
function partsOf(body: DocumentFragment): Part[] {
    const parts: Part[] = [];
    for (const node of body.childNodes) {
        if (node instanceof HTMLHeadingElement && node.localName === 'h2') {
            parts.push({ title: node.textContent.trim(), nodes: [] });
        } else {
            parts.at(-1)?.nodes.push(node);
        }
    }
    return parts.filter(part => part.title && part.nodes.length);
}

const KEEP = new Set([
    'p',
    'h2',
    'h3',
    'h4',
    'ul',
    'ol',
    'li',
    'strong',
    'b',
    'em',
    'i',
    'code',
    'blockquote',
    'table',
    'thead',
    'tbody',
    'tr',
    'th',
    'td',
    'br'
]);
const DROP = new Set([
    'script',
    'style',
    'img',
    'iframe',
    'svg',
    'video',
    'audio',
    'object',
    'embed',
    'button',
    'form',
    'noscript'
]);

/** Copies only what is on the list: no attributes but https links, no pictures, code as plain text. */
function copyClean(from: Node, into: Node): void {
    for (const node of from.childNodes) {
        if (node instanceof Text) {
            into.appendChild(document.createTextNode(node.textContent));
            continue;
        }
        if (!(node instanceof Element) || DROP.has(node.localName)) continue;
        const tag = node.localName;
        if (tag === 'pre') {
            const pre = document.createElement('pre');
            const code = document.createElement('code');
            code.textContent = node.textContent;
            pre.append(code);
            into.appendChild(pre);
        } else if (tag === 'a') {
            const href = node.getAttribute('href') ?? '';
            if (/^https:\/\//i.test(href)) {
                const link = document.createElement('a');
                link.href = href;
                link.target = '_blank';
                link.rel = 'noopener';
                copyClean(node, link);
                into.appendChild(link);
            } else {
                copyClean(node, into);
            }
        } else if (KEEP.has(tag)) {
            const out = document.createElement(tag);
            copyClean(node, out);
            into.appendChild(out);
        } else {
            copyClean(node, into);
        }
    }
}

/** The blog's HTML, rebuilt through the list above. */
function cleanHtml(html: string): DocumentFragment {
    const out = document.createDocumentFragment();
    copyClean(new DOMParser().parseFromString(html, 'text/html').body, out);
    return out;
}

/** Markdown is turned into HTML by a renderer that escapes everything it does not generate itself. */
function markdownFragment(markdown: string): DocumentFragment {
    const holder = document.createElement('template');
    holder.innerHTML = renderMarkdown(markdown);
    return holder.content;
}

/** The first sentence of a part's first paragraph. */
function sentenceOf(part: Part): string {
    const paragraph = part.nodes.find(node => node instanceof HTMLParagraphElement);
    const text = paragraph?.textContent.replace(/\s+/g, ' ').trim() ?? '';
    const sentence = /^(.+?[.!?])(\s|$)/.exec(text)?.[1] ?? text;
    return sentence.length > 200 ? `${sentence.slice(0, 197)}…` : sentence;
}

const EMPTY: Summary = { jumps: [], lines: [], groups: [], skins: [], chromas: [], collections: [] };

/**
 * Every part becomes a name to point at, with its full text on hover, so the summary holds the whole write-up.
 * A write-up without parts is shown as it is.
 */
function notesOf(title: string, dated: { date?: string }, body: DocumentFragment, link: Notes['link']): Notes {
    const parts = partsOf(body);
    if (!parts.length) return { title, ...dated, headlines: [], summary: EMPTY, body, link };
    const changes = parts.map(part => {
        const detail = document.createDocumentFragment();
        detail.append(...part.nodes.map(node => node.cloneNode(true)));
        return { name: part.title, verdict: 'added' as const, detail };
    });
    return {
        title,
        ...dated,
        headlines: parts.slice(0, 4).map(part => part.title),
        summary: {
            ...EMPTY,
            lines: parts.map(part => ({ label: part.title, text: sentenceOf(part) })).filter(line => line.text),
            groups: [{ label: "What's new", changes, notes: [] }]
        },
        link
    };
}

interface BlogPost {
    html: string;
    link: string;
}

/** The announcement post of a minor version, for those the documentation has no page for. */
async function blogPost(minor: string, newest: boolean): Promise<BlogPost | undefined> {
    const slug = `announcing-typescript-${minor.replace('.', '-')}`;
    try {
        const posts = listOf(
            await getJson(`${TS_BLOG}?slug=${slug}&_fields=link,content`, newest ? LIST_MS : SETTLED_MS)
        );
        const post = posts[0];
        const content = isRecord(post) && isRecord(post['content']) ? str(post['content']['rendered']) : '';
        const link = isRecord(post) ? str(post['link']) : '';
        return content && link.startsWith('https://devblogs.microsoft.com/') ? { html: content, link } : undefined;
    } catch {
        // The release stub below still has a link
        return undefined;
    }
}

export const typescript: Product = {
    id: 'typescript',
    name: 'TypeScript',
    section: 'programming',
    hue: 210,
    async versions() {
        const { written, releases } = await tsIndex();
        return [...new Set([...written, ...releases.keys()])].map(id => ({ id, label: id })).sort(byNewest);
    },
    async notes(version, newest): Promise<Notes> {
        const { written, releases } = await tsIndex();
        const release = releases.get(version.id);
        const dated = release?.date ? { date: release.date } : {};
        const title = `TypeScript ${version.id}`;
        if (written.has(version.id)) {
            const file = encodeURIComponent(`TypeScript ${version.id}.md`);
            const text = await getText(`${TS_DOCS}/release-notes/${file}`, newest ? LIST_MS : SETTLED_MS);
            return notesOf(title, dated, markdownFragment(text.replace(/^---[\s\S]*?\n---[ \t]*\n/, '')), {
                label: 'typescriptlang.org',
                url: `https://www.typescriptlang.org/docs/handbook/release-notes/typescript-${version.id.replace('.', '-')}.html`
            });
        }
        const post = await blogPost(version.id, newest);
        if (post) return notesOf(title, dated, cleanHtml(post.html), { label: 'the TypeScript blog', url: post.link });
        // The documentation has no page for this version yet; GitHub only has a short note
        const stub = release?.body.trim() ?? '';
        return {
            title,
            ...dated,
            headlines: [],
            summary: EMPTY,
            body: markdownFragment(
                `${stub || 'No release notes have been published for this version yet.'}\n\nThe full write-up for this version is not in the documentation yet. Follow the link below for the announcement.`
            ),
            link: {
                label: 'the release on GitHub',
                url: release?.url ?? 'https://github.com/microsoft/TypeScript/releases'
            }
        };
    }
};
