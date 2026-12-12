/**
 * Rebuilds the lines of a PDF from where its text sits on the page, the way simple resume parsers do. Text at the
 * same height becomes one line, so side-by-side columns get mixed here just as they do in those systems.
 */
export async function readPdfLines(file: File): Promise<string> {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
    const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
    const doc = await task.promise;
    const out: string[] = [];

    for (let n = 1; n <= doc.numPages; n++) {
        const { items } = await (await doc.getPage(n)).getTextContent();
        const rows: { y: number; parts: { x: number; width: number; str: string }[] }[] = [];
        for (const item of items) {
            if (!('str' in item) || !item.str.trim()) continue;
            const x = item.transform[4] as number;
            const y = item.transform[5] as number;
            let row = rows.find(r => Math.abs(r.y - y) < 3);
            if (!row) rows.push((row = { y, parts: [] }));
            row.parts.push({ x, width: item.width, str: item.str });
        }
        // PDF coordinates start at the bottom of the page
        for (const row of rows.sort((a, b) => b.y - a.y)) {
            let line = '';
            let end = 0;
            for (const part of row.parts.sort((a, b) => a.x - b.x)) {
                // A wide gap is kept as two spaces: it separates things that only share a line
                const gap = part.x - end;
                if (line) line += gap > 10 ? '  ' : gap > 1 ? ' ' : '';
                line += part.str;
                end = part.x + part.width;
            }
            out.push(line.trim());
        }
    }

    await task.destroy();
    return out.join('\n');
}
