/// <reference types="vite/client" />

declare module '*?raw' {
    const content: string;
    export default content;
}

declare module 'upng-js' {
    export function encode(imgs: ArrayBuffer[], w: number, h: number, cnum: number, dels?: number[]): ArrayBuffer;
}

declare module 'imagetracerjs' {
    export interface ImageTracerOptions {
        ltres?: number;
        qtres?: number;
        pathomit?: number;
        colorsampling?: number;
        numberofcolors?: number;
        mincolorratio?: number;
        colorquantcycles?: number;
        blurradius?: number;
        blurdelta?: number;
        scale?: number;
        roundcoords?: number;
        viewbox?: boolean;
        desc?: boolean;
    }

    const ImageTracer: {
        imagedataToSVG: (imgd: ImageData, options?: ImageTracerOptions | string) => string;
    };
    export default ImageTracer;
}

declare module 'svgo/browser' {
    export interface SvgoConfig {
        multipass?: boolean;
        floatPrecision?: number;
    }
    export function optimize(input: string, config?: SvgoConfig): { data: string };
}
