import { renderMarkdown } from '../fileViewer/markdown';
import { LIST_MS, SETTLED_MS, getJson, getText, isRecord, listOf, str } from './fetch';
import type { Notes, Product, Summary, Version } from './types';

const TS_DOCS = 'https://raw.githubusercontent.com/microsoft/TypeScript-Website/v2/packages/documentation/copy/en';
const TS_LIST =
    'https://api.github.com/repos/microsoft/TypeScript-Website/contents/packages/documentation/copy/en/release-notes';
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

/** Markdown marks taken out of a line, so that it reads as plain text. */
const plain = (line: string): string =>
    line
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/[`*_]/g, '')
        .trim();

/** The first heading of each part of a release's write-up, without Markdown marks. */
function headingsOf(markdown: string): string[] {
    return markdown
        .split('\n')
        .filter(line => line.startsWith('## '))
        .map(line => plain(line.slice(3)))
        .filter(Boolean)
        .slice(0, 4);
}

/** Each part of a write-up with its first sentence. */
function sentencesOf(markdown: string): Summary['lines'] {
    const found: Summary['lines'] = [];
    let label = '';
    let fenced = false;
    for (const raw of markdown.split('\n')) {
        const line = raw.trim();
        if (/^(```|~~~)/.test(line)) fenced = !fenced;
        if (fenced || /^(```|~~~)/.test(line)) continue;
        if (line.startsWith('## ')) {
            label = plain(line.slice(3));
            continue;
        }
        // A paragraph: not a list, quote, table, credit line or markup
        if (!label || !line || /^([#>|*+<-]|\d+[.)])/.test(line) || found.some(part => part.label === label)) continue;
        const text = plain(line);
        const sentence = /^(.+?[.!?])(\s|$)/.exec(text)?.[1] ?? text;
        found.push({ label, text: sentence.length > 200 ? `${sentence.slice(0, 197)}…` : sentence });
    }
    return found.slice(0, 6);
}

/** Markdown is turned into HTML by a renderer that escapes everything it does not generate itself. */
function markdownFragment(markdown: string): { body: DocumentFragment; jumps: Summary['jumps'] } {
    const holder = document.createElement('template');
    holder.innerHTML = renderMarkdown(markdown);
    const body = holder.content;
    const jumps = [...body.querySelectorAll('h2')].map((heading, i) => {
        heading.id = `pn-part-${String(i)}`;
        return { label: heading.textContent.trim(), anchor: heading.id };
    });
    return { body, jumps: jumps.slice(0, 12) };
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
            const markdown = text.replace(/^---[\s\S]*?\n---[ \t]*\n/, '');
            const { body, jumps } = markdownFragment(markdown);
            return {
                title,
                ...dated,
                headlines: headingsOf(markdown),
                summary: { jumps, lines: sentencesOf(markdown), groups: [], skins: [], chromas: [], collections: [] },
                body,
                link: {
                    label: 'typescriptlang.org',
                    url: `https://www.typescriptlang.org/docs/handbook/release-notes/typescript-${version.id.replace('.', '-')}.html`
                }
            };
        }
        // The documentation has no page for this version yet; GitHub only has a short note
        const stub = release?.body.trim() ?? '';
        return {
            title,
            ...dated,
            headlines: [],
            summary: { jumps: [], lines: [], groups: [], skins: [], chromas: [], collections: [] },
            body: markdownFragment(
                `${stub || 'No release notes have been published for this version yet.'}\n\nThe full write-up for this version is not in the documentation yet. Follow the link below for the announcement.`
            ).body,
            link: {
                label: 'the release on GitHub',
                url: release?.url ?? 'https://github.com/microsoft/TypeScript/releases'
            }
        };
    }
};
