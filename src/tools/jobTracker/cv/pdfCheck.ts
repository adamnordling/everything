/** Reads a downloaded PDF back the way a parser would, and compares it with what the preview shows. */

export interface PdfReport {
    /** False for a scanned or image-only file. */
    hasText: boolean;
    total: number;
    missing: string[];
    headingsInOrder: boolean;
}

/** Line breaks, letter case and ligatures differ between a page and its PDF, so none of them count. */
const squash = (value: string): string => value.normalize('NFKC').replace(/\s+/g, '').toLowerCase();

async function readText(file: File): Promise<string> {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
    const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
    const doc = await task.promise;
    let text = '';
    for (let n = 1; n <= doc.numPages; n++) {
        const { items } = await (await doc.getPage(n)).getTextContent();
        text += items.map(item => ('str' in item ? item.str : '')).join(' ');
    }
    await task.destroy();
    return text;
}

export async function checkPdf(file: File, preview: HTMLElement): Promise<PdfReport> {
    const text = squash(await readText(file));
    const parts = [...preview.querySelectorAll('h1, h2, h3, em, li, p:not(.contact), .contact span')]
        .map(node => (node.textContent ?? '').trim())
        .filter(Boolean);

    let at = 0;
    const headingsInOrder = [...preview.querySelectorAll('h2')].every(node => {
        const found = text.indexOf(squash(node.textContent ?? ''), at);
        at = found + 1;
        return found >= 0;
    });

    return {
        hasText: text.length > 0,
        total: parts.length,
        missing: parts.filter(part => !text.includes(squash(part))),
        headingsInOrder
    };
}
