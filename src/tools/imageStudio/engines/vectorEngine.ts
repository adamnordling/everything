import { sanitizeSvg, validatePixelBounds } from '../../../core/imageFile';
import type { MediaConversionSettings } from '../types';

async function optimizeSafeSvg(svg: string, multipass: boolean): Promise<string> {
    const { optimize } = await import('svgo/browser');
    const result = optimize(svg, {
        multipass,
        floatPrecision: 2
    });
    return result.data;
}

/** Only on the page: cleaning a file from elsewhere needs a DOMParser, which workers lack. */
export async function optimizeSvgText(rawSvg: string, multipass: boolean): Promise<string> {
    return await optimizeSafeSvg(sanitizeSvg(rawSvg), multipass);
}

/** Runs in the worker, as tracing a large picture would freeze the page. */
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
        // Made here from plain pixels, so there is nothing to clean out of it
        return await optimizeSafeSvg(traced, true);
    }
    return traced;
}
