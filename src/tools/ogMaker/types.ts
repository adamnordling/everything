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
export type OgBgKind = 'painterly' | 'mesh' | 'linear' | 'solid' | 'image';
export type OgPatternKind = 'none' | 'dots' | 'grid' | 'stripes' | 'spotlight' | 'rings';
export type OgIconPreset = 'none' | 'everything' | 'terminal' | 'shield' | 'code' | 'sparkles' | 'globe' | 'custom';
export type OgPortraitShape = 'rounded' | 'circle' | 'square';
export type OgSocialPreviewPlatform = 'linkedin' | 'twitter' | 'discord' | 'slack' | 'whatsapp';
export type OgExportFormat = 'image/png' | 'image/webp' | 'image/jpeg';

export interface OgMakerState {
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
    safeInsetPct: number; // 6..22%
    contentScale: number; // 75..125%
    glassEnabled: boolean;
    glassOpacity: number; // 0..90
    glassRadius: number; // 0..36

    // Copy & Typography
    eyebrow: string;
    headline: string;
    subtitle: string;
    subtitleMaxLines: number; // 0 = Unlimited, 1..8 = max rows
    subtitleLineHeight: number; // 1.10..1.75
    subtitleWidthPct: number; // 55..100
    subtitleGap: number; // 4..36px
    subtitleAlign: OgSubtitleAlign;
    subtitleWeight: number; // 400..700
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
    portraitSizePct: number; // 45..95
    portraitTiltDeg: number; // -10..10
    portraitBorder: boolean;

    // Background & Effects
    paletteId: string;
    bgKind: OgBgKind;
    bgColor1: string;
    bgColor2: string;
    bgColor3: string;
    bgAngle: number;
    bgImageDataUrl: string;
    bgImageBlur: number;
    bgImageDim: number;
    pattern: OgPatternKind;
    patternOpacity: number;
    grainAmount: number; // 0..40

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

export function createDefaultOgState(): OgMakerState {
    return {
        template: 'portrait-card',
        sizePreset: 'og-standard',
        width: 1200,
        height: 630,
        exportScale: 1,
        exportFormat: 'image/png',
        exportQuality: 90,

        safeGuide: 'linkedin',
        alignMode: 'center-safe',
        safeInsetPct: 12,
        contentScale: 100,
        glassEnabled: true,
        glassOpacity: 36,
        glassRadius: 20,

        eyebrow: 'PORTFOLIO · SOFTWARE ENGINEER',
        headline: 'Adam *Nordling*',
        subtitle: 'Building fast, local-first developer tools, secure web systems & clean UI.',
        subtitleMaxLines: 0,
        subtitleLineHeight: 1.38,
        subtitleWidthPct: 92,
        subtitleGap: 14,
        subtitleAlign: 'auto',
        subtitleWeight: 500,
        brandName: 'Everything Suite',
        domain: 'adamnordling.se',
        metaTag: '2026',
        tagsCsv: 'TypeScript, Systems, Security',
        titleFontId: 'plus-jakarta',
        titleWeight: 800,
        titleSize: 64,
        titleLineHeight: 1.08,
        bodyFontId: 'jetbrains-mono',
        bodySize: 24,
        textShadow: false,

        iconPreset: 'everything',
        iconSize: 42,
        customLogoDataUrl: '',
        portraitDataUrl: '',
        portraitShape: 'rounded',
        portraitSizePct: 76,
        portraitTiltDeg: 3,
        portraitBorder: true,

        paletteId: 'cobalt-terracotta',
        bgKind: 'painterly',
        bgColor1: '#0e2144',
        bgColor2: '#194691',
        bgColor3: '#ba3722',
        bgAngle: 135,
        bgImageDataUrl: '',
        bgImageBlur: 8,
        bgImageDim: 45,
        pattern: 'dots',
        patternOpacity: 14,
        grainAmount: 16,

        textColor: '#ffffff',
        mutedColor: '#dbe4f0',
        accentColor: '#93c5fd',
        cardColor: '#080d19',
        borderColor: '#ffffff',

        ogSiteName: 'Everything · Adam Nordling',
        ogTitle: 'Everything: Developer & Utility Suite',
        ogDescription:
            'Local-first developer toolbox: Image & PDF converter, SHA & CSP studio, flashcards, Brain Lab & Windows playbook.',
        ogUrl: 'https://everything.adamnordling.se/',
        ogImageUrl: 'https://everything.adamnordling.se/og-image.png',
        ogImageAlt: 'Everything: Developer and Utility Suite preview card',
        ogType: 'website',
        ogLocale: 'en_US',
        twitterCard: 'summary_large_image',
        twitterHandle: '@adamnordling'
    };
}
