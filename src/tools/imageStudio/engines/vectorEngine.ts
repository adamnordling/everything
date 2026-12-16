import { sanitizeSvg, validatePixelBounds } from '../../../core/imageFile';
import type { MediaConversionSettings } from '../types';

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
