import type { CvData } from './cvDocument';

/**
 * Hides the email address and phone number in the finished document for good. Each becomes a picture of blurred,
 * made-up characters of the same size, so the picture holds nothing to recover, and the text and its mailto: link are
 * removed from the page. Nothing is only styled to look blurred: that could be selected or crawled.
 */

export interface Redact {
    email: boolean;
    phone: boolean;
}

const squash = (text: string): string => text.replace(/\s+/g, ' ').trim();

/** The texts to hide, the longest first. */
export function secretsOf(data: CvData): string[] {
    const { email, phone } = data.fields;
    const list = [...(data.redact.email ? [squash(email)] : []), ...(data.redact.phone ? [squash(phone)] : [])];
    return list.filter(s => s.length >= 2).sort((a, b) => b.length - a.length);
}

const matcher = (secrets: string[]): RegExp =>
    new RegExp(
        secrets
            .map(s =>
                s
                    .split(' ')
                    .map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
                    .join('\\s+')
            )
            .join('|'),
        'gi'
    );

const CHARACTERS = 'abcdefghijklmnopqrstuvwxyz0123456789';

const fake = (length: number): string =>
    Array.from(crypto.getRandomValues(new Uint8Array(length)), n => CHARACTERS[n % CHARACTERS.length]).join('');

/** Shrinks to a few blocks, then spreads them out again with a blur: what was drawn cannot be got back. */
function smear(doc: Document, source: HTMLCanvasElement, cell: number): HTMLCanvasElement {
    const small = doc.createElement('canvas');
    small.width = Math.max(1, Math.round(source.width / cell));
    small.height = Math.max(1, Math.round(source.height / cell));
    small.getContext('2d')?.drawImage(source, 0, 0, small.width, small.height);
    const out = doc.createElement('canvas');
    out.width = source.width;
    out.height = source.height;
    const ctx = out.getContext('2d');
    if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.filter = `blur(${String(cell * 0.7)}px)`;
        ctx.drawImage(small, 0, 0, out.width, out.height);
    }
    return out;
}

/**
 * A picture standing in for `text` in the style of `at`: as wide as the text and no taller than its line, so the
 * layout stays as it was. The blur spreads past the picture's box through negative margins.
 */
function blurredText(doc: Document, text: string, at: Element): HTMLImageElement {
    const css = doc.defaultView?.getComputedStyle(at);
    const size = parseFloat(css?.fontSize ?? '') || 14;
    const family = css?.fontFamily ?? 'sans-serif';
    const font = (px: number): string => `${css?.fontStyle ?? ''} ${css?.fontWeight ?? ''} ${String(px)}px ${family}`;
    const scale = 3;
    const probe = doc.createElement('canvas').getContext('2d');
    if (probe) probe.font = font(size);
    const width = Math.ceil(probe?.measureText(text).width ?? text.length * size * 0.55);
    const height = Math.ceil(size * 1.2);
    const pad = Math.ceil(size * 0.5);
    const sharp = doc.createElement('canvas');
    sharp.width = (width + pad * 2) * scale;
    sharp.height = (height + pad * 2) * scale;
    const ctx = sharp.getContext('2d');
    if (ctx) {
        ctx.font = font(size * scale);
        ctx.fillStyle = css?.color ?? '#000';
        const letters = fake(text.replace(/\s/g, '').length || 1);
        ctx.fillText(letters, pad * scale, (pad + height * 0.78) * scale, width * scale);
    }
    const picture = doc.createElement('img');
    picture.alt = '';
    picture.src = smear(doc, sharp, size * scale * 0.3).toDataURL('image/png');
    const drop = height * 0.22 + pad;
    picture.style.cssText = `width:${String(width + pad * 2)}px;height:${String(height + pad * 2)}px;margin:-${String(pad)}px;vertical-align:-${String(drop)}px;max-width:none`;
    picture.dataset['redacted'] = '';
    return picture;
}

/** Replaces the email and phone number in `body`, the finished document. Returns what could still be found in it. */
export function redact(body: HTMLElement, data: CvData): string[] {
    const doc = body.ownerDocument;
    const secrets = secretsOf(data);
    if (!secrets.length) return [];
    const find = matcher(secrets);

    const walker = doc.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node as Text);
    for (const node of nodes) {
        const parent = node.parentElement;
        const text = node.data;
        if (!parent) continue;
        find.lastIndex = 0;
        if (!find.test(text)) continue;
        // `test` moved the position on, and matchAll starts from it
        find.lastIndex = 0;
        const parts = doc.createDocumentFragment();
        let end = 0;
        for (const found of text.matchAll(find)) {
            parts.append(text.slice(end, found.index), blurredText(doc, found[0], parent));
            end = found.index + found[0].length;
        }
        parts.append(text.slice(end));
        node.replaceWith(parts);
    }

    // What is left in an attribute, such as the address in mailto:
    const unescaped = (value: string): string => {
        try {
            return decodeURIComponent(value);
        } catch {
            return value;
        }
    };
    const holds = (value: string): boolean =>
        [value, unescaped(value)].some(v => {
            find.lastIndex = 0;
            return find.test(v);
        });
    for (const element of body.querySelectorAll('*')) {
        for (const attribute of [...element.attributes]) {
            if (attribute.name !== 'src' && holds(attribute.value)) element.removeAttribute(attribute.name);
        }
    }

    // Looked for again in what will be printed, so a hole in the above shows rather than leaks
    const left = squash(body.textContent).toLowerCase();
    const attributes = [...body.querySelectorAll('*')]
        .flatMap(e => [...e.attributes].filter(a => a.name !== 'src').map(a => squash(a.value).toLowerCase()))
        .join('\n');
    return secrets.filter(s => left.includes(s.toLowerCase()) || attributes.includes(s.toLowerCase()));
}
