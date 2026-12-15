import { bytesToBase64 } from './hashCore';

export type CspAlgo = 'SHA-256' | 'SHA-384' | 'SHA-512';

export interface ParsedCspEntry {
    index: number;
    kind: 'inline-script' | 'data-script' | 'external-script' | 'inline-style' | 'external-style' | 'inline-attr';
    label: string;
    detail: string;
    cspToken: string | null;
    preview: string;
    warning: string | null;
}

export interface CspHeadAnalysis {
    entries: ParsedCspEntry[];
    scriptTokens: string[];
    styleTokens: string[];
    externalScripts: string[];
    externalStyles: string[];
    warnings: string[];
    headersSnippet: string;
    metaTagSnippet: string;
}

/** Import maps and speculation rules are not listed: the browser acts on them, so script-src applies. */
const DATA_SCRIPT_TYPES = new Set([
    'application/ld+json',
    'application/json',
    'text/template',
    'text/html',
    'text/plain'
]);

async function computeCspToken(text: string, algo: CspAlgo): Promise<string> {
    const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const bytes = new TextEncoder().encode(normalized);
    const digest = await crypto.subtle.digest(algo, bytes);
    const prefix = algo === 'SHA-256' ? 'sha256' : algo === 'SHA-384' ? 'sha384' : 'sha512';
    return `'${prefix}-${bytesToBase64(new Uint8Array(digest))}'`;
}

export async function analyzeHtmlHeadForCsp(
    htmlInput: string,
    algo: CspAlgo,
    includeDataBlocks = false
): Promise<CspHeadAnalysis> {
    const parser = new DOMParser();
    const wrapped = /<html|<head|<body/i.test(htmlInput) ? htmlInput : `<head>${htmlInput}</head>`;
    const doc = parser.parseFromString(wrapped, 'text/html');

    const entries: ParsedCspEntry[] = [];
    const scriptTokens: string[] = [];
    const styleTokens: string[] = [];
    const externalScripts: string[] = [];
    const externalStyles: string[] = [];
    const warnings: string[] = [];

    let idx = 1;

    const scripts = Array.from(doc.querySelectorAll('script'));
    for (const sc of scripts) {
        const src = sc.getAttribute('src');
        const typeAttr = (sc.getAttribute('type') ?? '').trim().toLowerCase();

        if (src) {
            externalScripts.push(src);
            const hasIntegrity = Boolean(sc.getAttribute('integrity'));
            const isRemote = /^https?:\/\//i.test(src);
            const warn = isRemote && !hasIntegrity ? 'External CDN script missing integrity="..." SRI attribute' : null;
            if (warn) warnings.push(`${src}: ${warn}`);
            entries.push({
                index: idx++,
                kind: 'external-script',
                label: `External <script src="${src}">`,
                detail: hasIntegrity ? `SRI: ${sc.getAttribute('integrity') ?? ''}` : 'No SRI hash',
                cspToken: null,
                preview: sc.outerHTML.slice(0, 140),
                warning: warn
            });
            continue;
        }

        const rawContent = sc.textContent;
        const isDataBlock = typeAttr !== '' && DATA_SCRIPT_TYPES.has(typeAttr);

        if (isDataBlock && !includeDataBlocks) {
            entries.push({
                index: idx++,
                kind: 'data-script',
                label: `<script type="${typeAttr}"> (Data Block)`,
                detail: 'Not executed by browser — CSP script-src does NOT require a hash for JSON-LD and other data blocks.',
                cspToken: null,
                preview: rawContent.trim().slice(0, 120),
                warning: null
            });
            continue;
        }

        const token = await computeCspToken(rawContent, algo);
        if (!scriptTokens.includes(token)) scriptTokens.push(token);

        entries.push({
            index: idx++,
            kind: isDataBlock ? 'data-script' : 'inline-script',
            label: typeAttr ? `Inline <script type="${typeAttr}">` : 'Inline <script>',
            detail: `${rawContent.length} chars`,
            cspToken: token,
            preview: rawContent.trim().slice(0, 140) || '(empty script)',
            warning: null
        });
    }

    const styles = Array.from(doc.querySelectorAll('style'));
    for (const st of styles) {
        const rawCss = st.textContent;
        const token = await computeCspToken(rawCss, algo);
        if (!styleTokens.includes(token)) styleTokens.push(token);

        entries.push({
            index: idx++,
            kind: 'inline-style',
            label: 'Inline <style>',
            detail: `${rawCss.length} chars`,
            cspToken: token,
            preview: rawCss.trim().slice(0, 140) || '(empty style)',
            warning: null
        });
    }

    const links = Array.from(doc.querySelectorAll('link[rel~="stylesheet"]'));
    for (const link of links) {
        const href = link.getAttribute('href') ?? '';
        if (!href) continue;
        externalStyles.push(href);
        const hasIntegrity = Boolean(link.getAttribute('integrity'));
        const isRemote = /^https?:\/\//i.test(href);
        const warn = isRemote && !hasIntegrity ? 'External CSS missing integrity="..." SRI attribute' : null;
        if (warn) warnings.push(`${href}: ${warn}`);
        entries.push({
            index: idx++,
            kind: 'external-style',
            label: `External <link href="${href}">`,
            detail: hasIntegrity ? `SRI: ${link.getAttribute('integrity') ?? ''}` : 'No SRI hash',
            cspToken: null,
            preview: link.outerHTML.slice(0, 140),
            warning: warn
        });
    }

    const allEls = Array.from(doc.querySelectorAll('*'));
    for (const el of allEls) {
        for (const attr of Array.from(el.attributes)) {
            const name = attr.name.toLowerCase();
            if (name.startsWith('on')) {
                const token = await computeCspToken(attr.value, algo);
                const warn = `Inline event handler ${name}="..." requires 'unsafe-hashes' + ${token} (better: move to addEventListener)`;
                warnings.push(warn);
                entries.push({
                    index: idx++,
                    kind: 'inline-attr',
                    label: `<${el.tagName.toLowerCase()} ${name}="...">`,
                    detail: "Requires 'unsafe-hashes'",
                    cspToken: token,
                    preview: attr.value.slice(0, 100),
                    warning: warn
                });
            }
        }
    }

    const remoteScriptHosts = collectUniqueOrigins(externalScripts);
    const remoteStyleHosts = collectUniqueOrigins(externalStyles);

    const scriptParts = ["'self'", ...scriptTokens, ...remoteScriptHosts];
    const styleParts = ["'self'", ...styleTokens, ...remoteStyleHosts];
    if (styleTokens.length === 0) {
        styleParts.push("'unsafe-inline'");
    }

    const cspLine = `Content-Security-Policy: default-src 'self'; script-src ${scriptParts.join(' ')}; style-src ${styleParts.join(' ')}; object-src 'none'; base-uri 'self';`;
    const headersSnippet = `/*\n  ${cspLine}`;
    const metaTagSnippet = `<meta http-equiv="Content-Security-Policy" content="${cspLine.replace('Content-Security-Policy: ', '')}" />`;

    return {
        entries,
        scriptTokens,
        styleTokens,
        externalScripts,
        externalStyles,
        warnings,
        headersSnippet,
        metaTagSnippet
    };
}

function collectUniqueOrigins(urls: string[]): string[] {
    const origins = new Set<string>();
    for (const u of urls) {
        if (/^https?:\/\//i.test(u)) {
            try {
                origins.add(new URL(u).origin);
            } catch {
                // Ignore malformed URLs
            }
        }
    }
    return Array.from(origins);
}
