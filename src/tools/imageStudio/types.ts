export type OutputFormat = 'webp' | 'avif' | 'jpeg' | 'png' | 'jxl' | 'ico' | 'svg';
export type ResizeMethod = 'lanczos3' | 'mitchell' | 'catrom' | 'triangle' | 'hqx';
export type SourceKind = 'raster' | 'svg' | 'jxl';

export interface MediaConversionSettings {
    format: OutputFormat;
    quality: number; // 1..100

    // Resize
    resizeEnabled: boolean;
    width: number;
    height: number;
    keepAspect: boolean;
    resizeMethod: ResizeMethod;

    // MozJPEG
    jpegProgressive: boolean;
    jpegChromaSubsample: boolean; // true = 4:2:0 (smaller), false = 4:4:4 (sharpest text/reds)
    jpegTrellis: boolean;
    jpegOptimizeCoding: boolean;
    jpegSmoothing: number; // 0..100
    jpegBackground: string; // hex e.g. '#ffffff'

    // WebP
    webpLossless: boolean;
    webpNearLossless: number; // 0..100 (100 = off)
    webpMethod: number; // 0..6 effort
    webpAlphaQuality: number; // 0..100
    webpSharpYuv: boolean;

    // AVIF
    avifSpeed: number; // 0 (best/slowest) .. 10 (fastest)
    avifSubsample: 1 | 2 | 3; // libavif's numbers: 1 = 4:2:0, 2 = 4:2:2, 3 = 4:4:4 (0 is greyscale)
    avifAlphaQuality: number; // 1..100
    avifSharpYuv: boolean;

    // JXL
    jxlLossless: boolean;
    jxlEffort: number; // 1..9

    // PNG (OxiPNG + TinyPNG-style Quantization)
    pngQuantize: boolean;
    pngColors: number; // 4..256
    pngOxipngLevel: number; // 1..6
    pngInterlace: boolean;
    pngOptimizeAlpha: boolean;

    // ICO
    icoSizes: number[]; // e.g. [16, 32, 48, 256]

    // SVG (Optimize or Raster Trace)
    svgOptimizeMultipass: boolean;
    svgTraceColors: number; // 2..32
    svgTraceDetail: number; // 0.1..5 (lower = sharper)
    svgTraceBlur: number; // 0..5
}

export interface BatchItem {
    id: string;
    file: File;
    name: string;
    sourceKind: SourceKind;
    originalSize: number;
    width: number;
    height: number;
    previewUrl: string;
    /** A small copy for the file strip, made once there are several files. */
    thumbUrl?: string;
    customSettings: MediaConversionSettings | null; // null = inherit global settings
    status: 'idle' | 'processing' | 'done' | 'error';
    errorMsg?: string;
    outputBlob?: Blob;
    outputFilename?: string;
    outputSize?: number;
}

export function createDefaultSettings(): MediaConversionSettings {
    return {
        format: 'webp',
        quality: 82,
        resizeEnabled: false,
        width: 0,
        height: 0,
        keepAspect: true,
        resizeMethod: 'lanczos3',
        jpegProgressive: true,
        jpegChromaSubsample: true,
        jpegTrellis: true,
        jpegOptimizeCoding: true,
        jpegSmoothing: 0,
        jpegBackground: '#ffffff',
        webpLossless: false,
        webpNearLossless: 100,
        webpMethod: 5,
        webpAlphaQuality: 90,
        webpSharpYuv: true,
        avifSpeed: 4,
        avifSubsample: 1,
        avifAlphaQuality: 85,
        avifSharpYuv: true,
        jxlLossless: false,
        jxlEffort: 7,
        pngQuantize: false,
        pngColors: 256,
        pngOxipngLevel: 3,
        pngInterlace: false,
        pngOptimizeAlpha: true,
        icoSizes: [16, 32, 48, 256],
        svgOptimizeMultipass: true,
        svgTraceColors: 8,
        svgTraceDetail: 1,
        svgTraceBlur: 0
    };
}

/** Whether the quality slider changes anything for these settings. */
export const usesQuality = (s: MediaConversionSettings): boolean =>
    s.format === 'jpeg' ||
    s.format === 'avif' ||
    (s.format === 'webp' && !s.webpLossless) ||
    (s.format === 'jxl' && !s.jxlLossless);
