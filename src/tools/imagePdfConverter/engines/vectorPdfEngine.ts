import { sanitizeSvg, validatePixelBounds } from '../../../core/imageFile';
import { MAX_PDF_PAGES } from '../security';
import type { MediaConversionSettings } from '../types';

async function closePdfDoc(doc: unknown): Promise<void> {
    const target = doc as { destroy: () => Promise<void> };
    await target.destroy();
}

export async function optimizeSvgText(rawSvg: string, multipass: boolean): Promise<string> {
    const safeSvg = sanitizeSvg(rawSvg);
    const { optimize } = await import('svgo/browser');
    const result = optimize(safeSvg, {
        multipass,
        floatPrecision: 2
    });
    return result.data;
}

export async function traceImageDataToSvg(imageData: ImageData, settings: MediaConversionSettings): Promise<string> {
    validatePixelBounds(imageData.width, imageData.height);
    const { default: ImageTracer } = await import('imagetracerjs');
    const traced = ImageTracer.imagedataToSVG(imageData, {
        numberofcolors: Math.max(2, Math.min(32, Math.round(settings.svgTraceColors))),
        ltres: settings.svgTraceDetail,
        qtres: settings.svgTraceDetail,
        pathomit: 6,
        blurradius: settings.svgTraceBlur,
        blurdelta: 20,
        viewbox: true,
        desc: false
    });

    if (settings.svgOptimizeMultipass) {
        return await optimizeSvgText(traced, true);
    }
    return traced;
}

export async function getPdfPageCount(pdfBuffer: ArrayBuffer): Promise<number> {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
    const doc = await pdfjs.getDocument({ data: pdfBuffer.slice(0) }).promise;
    const count = doc.numPages;
    await closePdfDoc(doc);
    if (count > MAX_PDF_PAGES) {
        throw new Error(`PDF has ${count} pages — exceeds the ${MAX_PDF_PAGES}-page browser safety limit`);
    }
    return count;
}

export async function renderPdfPagesToImages(
    pdfBuffer: ArrayBuffer,
    dpi: number,
    targetFormat: 'png' | 'jpeg' | 'webp',
    quality: number
): Promise<Array<{ pageNum: number; blob: Blob; width: number; height: number }>> {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

    const doc = await pdfjs.getDocument({ data: pdfBuffer.slice(0) }).promise;
    try {
        if (doc.numPages > MAX_PDF_PAGES) {
            throw new Error(`PDF has ${doc.numPages} pages — max ${MAX_PDF_PAGES} pages allowed`);
        }

        const scale = dpi / 72;
        const mime = targetFormat === 'jpeg' ? 'image/jpeg' : targetFormat === 'webp' ? 'image/webp' : 'image/png';
        const out: Array<{ pageNum: number; blob: Blob; width: number; height: number }> = [];

        for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
            const page = await doc.getPage(pageNum);
            const viewport = page.getViewport({ scale });
            const w = Math.round(viewport.width);
            const h = Math.round(viewport.height);
            validatePixelBounds(w, h);

            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('2D canvas unavailable for PDF rendering');

            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            await page.render({ canvasContext: ctx, viewport, canvas }).promise;

            const blob = await new Promise<Blob>((resolve, reject) => {
                canvas.toBlob(
                    b => {
                        if (b) resolve(b);
                        else reject(new Error(`Failed to render PDF page ${pageNum}`));
                    },
                    mime,
                    quality / 100
                );
            });

            out.push({ pageNum, blob, width: canvas.width, height: canvas.height });
        }
        return out;
    } finally {
        await closePdfDoc(doc);
    }
}

export async function buildPdfFromImageBlobs(
    images: Array<{ bytes: ArrayBuffer; type: 'png' | 'jpeg'; width: number; height: number }>
): Promise<Uint8Array> {
    const { PDFDocument } = await import('pdf-lib');
    const pdfDoc = await PDFDocument.create();

    for (const img of images) {
        const embedded = img.type === 'png' ? await pdfDoc.embedPng(img.bytes) : await pdfDoc.embedJpg(img.bytes);
        const page = pdfDoc.addPage([img.width, img.height]);
        page.drawImage(embedded, {
            x: 0,
            y: 0,
            width: img.width,
            height: img.height
        });
    }

    return await pdfDoc.save();
}
