export type OgTemplateId =
    | 'center-hero'
    | 'painterly-glass'
    | 'portrait-card'
    | 'terminal-dev'
    | 'split-mockup'
    | 'editorial-blog'
    | 'release-notes'
    | 'bento-swiss';

export type OgSizePresetId =
    'og-standard' | 'twitter-large' | 'github-social' | 'linkedin-link' | 'square-1-1' | 'custom';

export type OgSafeGuide = 'none' | 'universal' | 'linkedin' | 'square' | 'thirds';
export type OgAlignMode = 'center-safe' | 'left-safe' | 'split';
export type OgSubtitleAlign = 'auto' | 'left' | 'center' | 'right';
export type OgBgKind = 'painterly' | 'mesh' | 'linear' | 'solid';
export type OgBgImageFit = 'cover' | 'contain' | 'inset' | 'fill';
export type OgPatternKind = 'none' | 'dots' | 'grid' | 'stripes' | 'spotlight' | 'rings';
export type OgIconPreset = 'none' | 'everything' | 'terminal' | 'shield' | 'code' | 'sparkles' | 'globe' | 'custom';
export type OgPortraitShape = 'rounded' | 'circle' | 'square';
export type OgSocialPreviewPlatform = 'linkedin' | 'twitter' | 'discord' | 'slack' | 'whatsapp';
export type OgExportFormat = 'image/png' | 'image/webp' | 'image/jpeg';

export interface OpenGraphMakerState {
    template: OgTemplateId;
    sizePreset: OgSizePresetId;
    width: number;
    height: number;
    exportScale: 1 | 2;
    exportFormat: OgExportFormat;
    exportQuality: number;

    // Safe-zone & layout framing
    safeGuide: OgSafeGuide;
    alignMode: OgAlignMode;
    safeInsetPct: number;
    contentScale: number;
    glassEnabled: boolean;
    glassOpacity: number;
    glassRadius: number;

    // Copy & Typography
    eyebrow: string;
    headline: string;
    subtitle: string;
    subtitleMaxLines: number;
    subtitleLineHeight: number;
    subtitleWidthPct: number;
    subtitleGap: number;
    subtitleAlign: OgSubtitleAlign;
    subtitleWeight: number;
    brandName: string;
    domain: string;
    metaTag: string;
    tagsCsv: string;
    titleFontId: string;
    titleWeight: number;
    titleSize: number;
    titleLineHeight: number;
    bodyFontId: string;
    bodySize: number;
    textShadow: boolean;

    // Brand Icon & Portrait
    iconPreset: OgIconPreset;
    iconSize: number;
    customLogoDataUrl: string;
    portraitDataUrl: string;
    portraitShape: OgPortraitShape;
    portraitSizePct: number;
    portraitTiltDeg: number;
    portraitBorder: boolean;

    // Background & Effects
    paletteId: string;
    bgKind: OgBgKind;
    bgColor1: string;
    bgColor2: string;
    bgColor3: string;
    bgAngle: number;
    bgImageDataUrl: string;
    bgImageFit: OgBgImageFit;
    bgImageOpacity: number;
    bgImageScale: number;
    bgImagePosY: number;
    bgImageBlur: number;
    bgImageDim: number;
    pattern: OgPatternKind;
    patternOpacity: number;
    grainAmount: number;

    // Colors
    textColor: string;
    mutedColor: string;
    accentColor: string;
    cardColor: string;
    borderColor: string;

    // Open Graph & SEO Metadata
    ogSiteName: string;
    ogTitle: string;
    ogDescription: string;
    ogUrl: string;
    ogImageUrl: string;
    ogImageAlt: string;
    ogType: 'website' | 'article' | 'profile';
    ogLocale: string;
    twitterCard: 'summary_large_image' | 'summary';
    twitterHandle: string;
}

export interface OgLoadedAssets {
    logoImg: HTMLImageElement | null;
    portraitImg: HTMLImageElement | null;
    bgImg: HTMLImageElement | null;
}

export function createDefaultOgState(): OpenGraphMakerState {
    return {
        template: 'painterly-glass',
        sizePreset: 'og-standard',
        width: 1200,
        height: 630,
        exportScale: 1,
        exportFormat: 'image/png',
        exportQuality: 90,

        safeGuide: 'universal',
        alignMode: 'center-safe',
        safeInsetPct: 12,
        contentScale: 100,
        glassEnabled: true,
        glassOpacity: 36,
        glassRadius: 14,

        eyebrow: 'LOCAL-FIRST · ZERO TELEMETRY',
        headline: 'Everything: *Developer* & Utility Suite',
        subtitle: 'Image resizer & converter, hash calculator, flashcards, brain training & Windows optimization.',
        subtitleMaxLines: 0,
        subtitleLineHeight: 1.38,
        subtitleWidthPct: 92,
        subtitleGap: 14,
        subtitleAlign: 'auto',
        subtitleWeight: 500,
        brandName: 'Everything',
        domain: 'everything.adamnordling.se',
        metaTag: 'Open Source',
        tagsCsv: 'WebAssembly, TypeScript, Privacy',
        titleFontId: 'plus-jakarta',
        titleWeight: 800,
        titleSize: 62,
        titleLineHeight: 1.08,
        bodyFontId: 'jetbrains-mono',
        bodySize: 23,
        textShadow: false,

        iconPreset: 'everything',
        iconSize: 40,
        customLogoDataUrl: '',
        portraitDataUrl: '',
        portraitShape: 'rounded',
        portraitSizePct: 76,
        portraitTiltDeg: 3,
        portraitBorder: true,

        paletteId: 'cobalt-sandstone',
        bgKind: 'painterly',
        bgColor1: '#0e2144',
        bgColor2: '#1b4996',
        bgColor3: '#94714e',
        bgAngle: 135,
        bgImageDataUrl: '',
        bgImageFit: 'cover',
        bgImageOpacity: 50,
        bgImageScale: 100,
        bgImagePosY: 0,
        bgImageBlur: 3,
        bgImageDim: 30,
        pattern: 'dots',
        patternOpacity: 18,
        grainAmount: 16,

        textColor: '#ffffff',
        mutedColor: '#dbe4f0',
        accentColor: '#b4c9e4',
        cardColor: '#080d19',
        borderColor: '#ffffff',

        ogSiteName: 'Everything · Adam Nordling',
        ogTitle: 'Everything: Developer & Utility Suite',
        ogDescription:
            'Local-first developer toolbox: Image resizer & converter, hash calculator, flashcards, brain training & Windows optimization.',
        ogUrl: 'https://everything.adamnordling.se/',
        ogImageUrl: 'https://everything.adamnordling.se/assets/og-image.png',
        ogImageAlt: 'Everything: Developer and Utility Suite preview card',
        ogType: 'website',
        ogLocale: 'en_US',
        twitterCard: 'summary_large_image',
        twitterHandle: '@adamnordling'
    };
}
