import { escapeHtml as esc } from '../../core/dom';
// Small, XSS-safe Markdown renderer. All text is HTML-escaped first; only tags generated here are emitted.
// Links are limited to http(s)/mailto and remote images are never fetched (privacy + CSP).

function safeUrl(url: string): string | null {
    const u = url.trim();
    return /^(https?:\/\/|mailto:)/i.test(u) ? u : null;
}

function inline(raw: string): string {
    // Finished HTML is set aside, so that a * or _ in code or in an address is not read as emphasis
    const kept: string[] = [];
    const keep = (html: string): string => {
        kept.push(html);
        return `\uE000${kept.length - 1}\uE000`;
    };
    let s = raw.replace(/`+([^`]+?)`+/g, (_m, code: string) => keep(`<code>${esc(code)}</code>`));
    s = esc(s);
    s = s.replace(
        /!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g,
        (_m, alt: string) => `<span class="fv-md-img">🖼 ${alt || 'image'}</span>`
    );
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)[^)]*\)/g, (_m, text: string, url: string) => {
        const safe = safeUrl(url.replace(/&amp;/g, '&'));
        return safe
            ? `${keep(`<a href="${esc(safe)}" target="_blank" rel="noopener noreferrer nofollow">`)}${text}</a>`
            : text;
    });
    s = s.replace(/&lt;(https?:\/\/[^\s&]+)&gt;/g, (_m, url: string) => {
        return keep(`<a href="${url}" target="_blank" rel="noopener noreferrer nofollow">${url}</a>`);
    });
    s = s
        .replace(
            /\*\*([^*]+)\*\*|__([^_]+)__/g,
            (_m, a: string | undefined, b: string | undefined) => `<strong>${a ?? b}</strong>`
        )
        .replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
        .replace(/(^|[^_\w])_([^_\s][^_]*)_(?!\w)/g, '$1<em>$2</em>')
        .replace(/~~([^~]+)~~/g, '<del>$1</del>');
    return s.replace(/\uE000(\d+)\uE000/g, (_m, i: string) => kept[Number(i)] ?? '');
}

const splitRow = (line: string): string[] =>
    line
        .trim()
        .replace(/^\||\|$/g, '')
        .split('|')
        .map(c => c.trim());

export function renderMarkdown(source: string): string {
    const lines = source.split('\u0000').join('').split('\uE000').join('').replace(/\r\n?/g, '\n').split('\n');
    const out: string[] = [];
    let i = 0;

    const isSpecial = (l: string): boolean =>
        /^\s{0,3}(#{1,6}\s|>|```|~~~|[-*+]\s|\d+[.)]\s)/.test(l) || /^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(l);

    while (i < lines.length) {
        const line = lines[i] as string;
        if (line.trim() === '') {
            i++;
            continue;
        }

        const fence = /^\s{0,3}(```|~~~)\s*([\w+-]*)/.exec(line);
        if (fence) {
            const body: string[] = [];
            i++;
            while (i < lines.length && !(lines[i] as string).trimStart().startsWith(fence[1] as string))
                body.push(lines[i++] as string);
            i++;
            out.push(`<pre class="fv-md-code"><code>${esc(body.join('\n'))}</code></pre>`);
            continue;
        }

        const heading = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
        if (heading) {
            out.push(
                `<h${(heading[1] as string).length}>${inline(heading[2] as string)}</h${(heading[1] as string).length}>`
            );
            i++;
            continue;
        }

        if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(line)) {
            out.push('<hr />');
            i++;
            continue;
        }

        if (/^\s{0,3}>/.test(line)) {
            const quote: string[] = [];
            while (i < lines.length && /^\s{0,3}>/.test(lines[i] as string))
                quote.push((lines[i++] as string).replace(/^\s{0,3}>\s?/, ''));
            out.push(`<blockquote>${renderMarkdown(quote.join('\n'))}</blockquote>`);
            continue;
        }

        if (
            line.includes('|') &&
            i + 1 < lines.length &&
            /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i + 1] as string)
        ) {
            const head = splitRow(line);
            const aligns = splitRow(lines[i + 1] as string).map(c =>
                c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : 'left'
            );
            i += 2;
            const body: string[][] = [];
            while (i < lines.length && (lines[i] as string).includes('|') && (lines[i] as string).trim() !== '')
                body.push(splitRow(lines[i++] as string));
            const td = (tag: string, c: string, idx: number): string =>
                `<${tag} style="text-align:${aligns[idx] ?? 'left'}">${inline(c)}</${tag}>`;
            out.push(
                `<table><thead><tr>${head.map((c, k) => td('th', c, k)).join('')}</tr></thead><tbody>${body
                    .map(r => `<tr>${r.map((c, k) => td('td', c, k)).join('')}</tr>`)
                    .join('')}</tbody></table>`
            );
            continue;
        }

        const listStart = /^(\s*)([-*+]|\d+[.)])\s+/.exec(line);
        if (listStart) {
            const stack: { indent: number; tag: 'ul' | 'ol' }[] = [];
            let html = '';
            while (i < lines.length) {
                const m = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(lines[i] as string);
                if (!m) {
                    // Indented continuation text belongs to the previous item.
                    if (
                        (lines[i] as string).trim() !== '' &&
                        /^\s{2,}\S/.test(lines[i] as string) &&
                        stack.length > 0
                    ) {
                        html += ` ${inline((lines[i] as string).trim())}`;
                        i++;
                        continue;
                    }
                    break;
                }
                const indent = (m[1] as string).replace(/\t/g, '    ').length;
                const tag = /\d/.test(m[2] as string) ? 'ol' : 'ul';
                while (
                    stack.length > 0 &&
                    indent < (stack[stack.length - 1] as { indent: number; tag: 'ul' | 'ol' }).indent
                ) {
                    html += `</li></${stack.pop()?.tag ?? 'ul'}>`;
                }
                const top = stack.at(-1);
                if (!top || indent > top.indent) {
                    html += `<${tag}>`;
                    stack.push({ indent, tag });
                } else html += '</li>';
                const task = /^\[([ xX])\]\s+(.*)$/.exec(m[3] as string);
                html += task
                    ? `<li class="fv-md-task">${task[1] === ' ' ? '☐' : '☑'} ${inline(task[2] as string)}`
                    : `<li>${inline(m[3] as string)}`;
                i++;
            }
            while (stack.length > 0) html += `</li></${stack.pop()?.tag ?? 'ul'}>`;
            out.push(html);
            continue;
        }

        const para: string[] = [];
        while (
            i < lines.length &&
            (lines[i] as string).trim() !== '' &&
            (para.length === 0 || !isSpecial(lines[i] as string))
        ) {
            para.push((lines[i++] as string).trim());
        }
        out.push(`<p>${inline(para.join(' '))}</p>`);
    }
    return out.join('\n');
}
