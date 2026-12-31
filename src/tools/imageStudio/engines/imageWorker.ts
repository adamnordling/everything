import type { MediaConversionSettings } from '../types';
import { traceImageDataToSvg } from './vectorEngine';
import { encodeIcoBinary, type IcoFrame } from '../../../core/icoEncoder';

export interface WorkerEncodeRequest {
    jobId: string;
    action: 'encode' | 'decode-jxl';
    rgbaBuffer?: ArrayBuffer;
    /** Sent instead of rgbaBuffer, so that reading the pixels does not hold up the page. */
    bitmap?: ImageBitmap;
    sourceWidth?: number;
    sourceHeight?: number;
    rawFileBuffer?: ArrayBuffer;
    settings?: MediaConversionSettings;
}

export interface WorkerEncodeResponse {
    jobId: string;
    ok: boolean;
    outputBuffer?: ArrayBuffer;
    decodedRgba?: ArrayBuffer;
    width?: number;
    height?: number;
    mimeType?: string;
    error?: string;
}

function parseHexRgb(hex: string): [number, number, number] {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return [255, 255, 255];
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return [Number.isFinite(r) ? r : 255, Number.isFinite(g) ? g : 255, Number.isFinite(b) ? b : 255];
}

/** Changes the pixels in place, as a copy of a large picture takes up to 160 MB. */
function flattenAlphaOnColor(imgData: ImageData, hexColor: string): void {
    const [bgR, bgG, bgB] = parseHexRgb(hexColor);
    const px = imgData.data;
    for (let i = 0; i < px.length; i += 4) {
        const alpha = px[i + 3] as number;
        if (alpha === 255) continue;
        const a = alpha / 255;
        const inv = 1 - a;
        px[i] = Math.round((px[i] as number) * a + bgR * inv);
        px[i + 1] = Math.round((px[i + 1] as number) * a + bgG * inv);
        px[i + 2] = Math.round((px[i + 2] as number) * a + bgB * inv);
        px[i + 3] = 255;
    }
}

async function maybeResize(imageData: ImageData, settings: MediaConversionSettings): Promise<ImageData> {
    if (!settings.resizeEnabled) return imageData;
    const targetW = Math.max(1, Math.round(settings.width || imageData.width));
    const targetH = Math.max(1, Math.round(settings.height || imageData.height));
    if (targetW === imageData.width && targetH === imageData.height) return imageData;

    const { default: resize } = await import('@jsquash/resize');
    return await resize(imageData, {
        width: targetW,
        height: targetH,
        method: settings.resizeMethod,
        fitMethod: 'stretch',
        premultiply: true,
        linearRGB: settings.resizeMethod !== 'hqx'
    });
}

async function encodePngWithOptions(imageData: ImageData, settings: MediaConversionSettings): Promise<ArrayBuffer> {
    const { optimise } = await import('@jsquash/oxipng');

    if (settings.pngQuantize) {
        const upng = await import('upng-js');
        const { buffer, byteOffset, byteLength } = imageData.data;
        // Copied only when the pixels are part of a larger buffer, as a copy takes up to 160 MB
        const rgba = byteLength === buffer.byteLength ? buffer : buffer.slice(byteOffset, byteOffset + byteLength);
        const colors = Math.max(4, Math.min(256, Math.round(settings.pngColors)));
        const quantized = upng.encode([rgba], imageData.width, imageData.height, colors);
        return await optimise(quantized, {
            level: Math.max(1, Math.min(6, settings.pngOxipngLevel)),
            interlace: settings.pngInterlace,
            optimiseAlpha: settings.pngOptimizeAlpha
        });
    }

    return await optimise(imageData, {
        level: Math.max(1, Math.min(6, settings.pngOxipngLevel)),
        interlace: settings.pngInterlace,
        optimiseAlpha: settings.pngOptimizeAlpha
    });
}

function bitmapToImageData(bitmap: ImageBitmap): ImageData {
    try {
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context unavailable');
        ctx.drawImage(bitmap, 0, 0);
        return ctx.getImageData(0, 0, bitmap.width, bitmap.height);
    } finally {
        bitmap.close();
    }
}

const workerScope = self as unknown as DedicatedWorkerGlobalScope;

workerScope.addEventListener('message', (event: MessageEvent<WorkerEncodeRequest>) => {
    void (async (): Promise<void> => {
        const req = event.data;
        try {
            if (req.action === 'decode-jxl' && req.rawFileBuffer) {
                const { decode } = await import('@jsquash/jxl');
                const decoded = await decode(req.rawFileBuffer);
                const copy = new Uint8ClampedArray(decoded.data).buffer;
                const resp: WorkerEncodeResponse = {
                    jobId: req.jobId,
                    ok: true,
                    decodedRgba: copy,
                    width: decoded.width,
                    height: decoded.height
                };
                workerScope.postMessage(resp, [copy]);
                return;
            }

            let workingData: ImageData;
            if (req.bitmap && req.settings) {
                workingData = bitmapToImageData(req.bitmap);
            } else if (req.rgbaBuffer && req.sourceWidth && req.sourceHeight && req.settings) {
                workingData = new ImageData(new Uint8ClampedArray(req.rgbaBuffer), req.sourceWidth, req.sourceHeight);
            } else {
                req.bitmap?.close();
                throw new Error('Missing worker image payload');
            }

            const settings = req.settings;
            // Icons have their own sizes and an SVG has none, so a resize left over from another format is not for them
            if (settings.format !== 'ico' && settings.format !== 'svg')
                workingData = await maybeResize(workingData, settings);

            let outBuf: ArrayBuffer;
            let mimeType: string;

            switch (settings.format) {
                case 'jpeg': {
                    const { encode } = await import('@jsquash/jpeg');
                    flattenAlphaOnColor(workingData, settings.jpegBackground);
                    outBuf = await encode(workingData, {
                        quality: settings.quality,
                        progressive: settings.jpegProgressive,
                        optimize_coding: settings.jpegOptimizeCoding,
                        smoothing: settings.jpegSmoothing,
                        // Off, or the encoder picks for itself and the checkbox means nothing
                        auto_subsample: false,
                        chroma_subsample: settings.jpegChromaSubsample ? 2 : 1,
                        trellis_multipass: settings.jpegTrellis,
                        trellis_opt_zero: settings.jpegTrellis
                    });
                    mimeType = 'image/jpeg';
                    break;
                }

                case 'webp': {
                    const { encode } = await import('@jsquash/webp');
                    outBuf = await encode(workingData, {
                        quality: settings.quality,
                        lossless: settings.webpLossless ? 1 : 0,
                        near_lossless: settings.webpLossless ? settings.webpNearLossless : 100,
                        method: Math.max(0, Math.min(6, settings.webpMethod)),
                        alpha_quality: settings.webpAlphaQuality,
                        use_sharp_yuv: settings.webpSharpYuv ? 1 : 0,
                        exact: settings.webpLossless ? 1 : 0
                    });
                    mimeType = 'image/webp';
                    break;
                }

                case 'avif': {
                    const { encode } = await import('@jsquash/avif');
                    outBuf = await encode(workingData, {
                        quality: settings.quality,
                        qualityAlpha: settings.avifAlphaQuality,
                        speed: Math.max(0, Math.min(10, settings.avifSpeed)),
                        subsample: settings.avifSubsample,
                        enableSharpYUV: settings.avifSharpYuv
                    });
                    mimeType = 'image/avif';
                    break;
                }

                case 'jxl': {
                    const { encode } = await import('@jsquash/jxl');
                    outBuf = await encode(workingData, {
                        quality: settings.jxlLossless ? 100 : settings.quality,
                        effort: Math.max(1, Math.min(9, settings.jxlEffort)),
                        lossless: settings.jxlLossless
                    });
                    mimeType = 'image/jxl';
                    break;
                }

                case 'png': {
                    outBuf = await encodePngWithOptions(workingData, settings);
                    mimeType = 'image/png';
                    break;
                }

                case 'ico': {
                    const { default: resize } = await import('@jsquash/resize');
                    const { optimise } = await import('@jsquash/oxipng');
                    const sizes =
                        settings.icoSizes.length > 0 ? [...settings.icoSizes].sort((a, b) => a - b) : [16, 32, 48, 256];
                    const frames: IcoFrame[] = [];
                    for (const size of sizes) {
                        const frameData =
                            workingData.width === size && workingData.height === size
                                ? workingData
                                : await resize(workingData, {
                                      width: size,
                                      height: size,
                                      method: 'lanczos3',
                                      fitMethod: 'contain',
                                      premultiply: true,
                                      linearRGB: true
                                  });
                        const pngBuf = await optimise(frameData, { level: 3, interlace: false, optimiseAlpha: true });
                        frames.push({ size, pngBytes: new Uint8Array(pngBuf) });
                    }
                    outBuf = encodeIcoBinary(frames);
                    mimeType = 'image/x-icon';
                    break;
                }

                case 'svg': {
                    const svg = await traceImageDataToSvg(workingData, settings);
                    outBuf = new TextEncoder().encode(svg).buffer;
                    mimeType = 'image/svg+xml;charset=utf-8';
                    break;
                }
            }

            const resp: WorkerEncodeResponse = {
                jobId: req.jobId,
                ok: true,
                outputBuffer: outBuf,
                width: workingData.width,
                height: workingData.height,
                mimeType
            };
            workerScope.postMessage(resp, [outBuf]);
        } catch (err) {
            const resp: WorkerEncodeResponse = {
                jobId: req.jobId,
                ok: false,
                error: err instanceof Error ? err.message : 'Worker encoding failed'
            };
            workerScope.postMessage(resp);
        }
    })();
});
