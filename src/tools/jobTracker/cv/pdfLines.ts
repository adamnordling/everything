/**
 * Rebuilds the lines of a page from where its text sits, the way simple resume parsers do. Text at the same height
 * becomes one line, so side-by-side columns get mixed here just as they do in those systems.
 */
interface Part {
    x: number;
    /** Grows down the page. */
    y: number;
    width: number;
    str: string;
}

/** `wide` is the gap that separates things which only share a line; it is kept as two spaces. */
function toLines(parts: Part[], wide: number): string[] {
    const rows: { y: number; parts: Part[] }[] = [];
    for (const part of parts) {
        const row = rows.find(r => Math.abs(r.y - part.y) < 4);
        if (row) row.parts.push(part);
        else rows.push({ y: part.y, parts: [part] });
    }
    return rows
        .sort((a, b) => a.y - b.y)
        .map(row => {
            let line = '';
            let end = 0;
            for (const part of row.parts.sort((a, b) => a.x - b.x)) {
                const gap = part.x - end;
                if (line) line += gap > wide ? '  ' : gap > 1 ? ' ' : '';
                line += part.str;
                end = part.x + part.width;
            }
            return line.trim();
        });
}

/** The preview as it is laid out, so a style that puts things side by side is read that way. */
export function previewLines(body: HTMLElement): string {
    const doc = body.ownerDocument;
    const walker = doc.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    const range = doc.createRange();
    const parts: Part[] = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (const word of (node.textContent ?? '').matchAll(/\S+/g)) {
            range.setStart(node, word.index);
            range.setEnd(node, word.index + word[0].length);
            const box = range.getBoundingClientRect();
            if (box.width) parts.push({ x: box.left, y: box.bottom, width: box.width, str: word[0] });
        }
    }
    return toLines(parts, 13).join('\n');
}

export async function readPdfLines(file: File): Promise<string> {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
    const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
    // A damaged or locked file throws, and its worker has to be stopped then too
    try {
        const doc = await task.promise;
        const out: string[] = [];

        for (let n = 1; n <= doc.numPages; n++) {
            const { items } = await (await doc.getPage(n)).getTextContent();
            const parts: Part[] = [];
            for (const item of items) {
                if (!('str' in item) || !item.str.trim()) continue;
                const x = item.transform[4] as number;
                // PDF coordinates start at the bottom of the page
                parts.push({ x, y: -(item.transform[5] as number), width: item.width, str: item.str });
            }
            out.push(...toLines(parts, 10));
        }

        return out.join('\n');
    } finally {
        await task.destroy();
    }
}
