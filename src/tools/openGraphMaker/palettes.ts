import type { OgSizePresetId, OgTemplateId } from './types';

export interface OgPaletteSpec {
    id: string;
    label: string;
    bgColor1: string;
    bgColor2: string;
    bgColor3: string;
    textColor: string;
    mutedColor: string;
    accentColor: string;
    cardColor: string;
    borderColor: string;
}

export const OG_PALETTES: OgPaletteSpec[] = [
    {
        id: 'cobalt-sandstone',
        label: 'Cobalt & Sandstone',
        bgColor1: '#0e2144',
        bgColor2: '#1b4996',
        bgColor3: '#94714e',
        textColor: '#ffffff',
        mutedColor: '#dbe4f0',
        accentColor: '#b4c9e4',
        cardColor: '#080d19',
        borderColor: '#ffffff'
    },
    {
        id: 'arctic-petrol',
        label: 'Arctic Petrol',
        bgColor1: '#071426',
        bgColor2: '#123a63',
        bgColor3: '#0f6b7d',
        textColor: '#ffffff',
        mutedColor: '#cbd5e1',
        accentColor: '#7dd3fc',
        cardColor: '#06101f',
        borderColor: '#e2e8f0'
    },
    {
        id: 'midnight-mint',
        label: 'Midnight Emerald',
        bgColor1: '#061218',
        bgColor2: '#0f3940',
        bgColor3: '#065f46',
        textColor: '#ffffff',
        mutedColor: '#cbd5e1',
        accentColor: '#34d399',
        cardColor: '#071319',
        borderColor: '#34d399'
    },
    {
        id: 'obsidian-indigo',
        label: 'Obsidian Indigo',
        bgColor1: '#09090b',
        bgColor2: '#1e1b4b',
        bgColor3: '#4338ca',
        textColor: '#ffffff',
        mutedColor: '#d4d4d8',
        accentColor: '#a5b4fc',
        cardColor: '#0c0c14',
        borderColor: '#a5b4fc'
    },
    {
        id: 'carbon-crimson',
        label: 'Carbon Rose',
        bgColor1: '#0b0d14',
        bgColor2: '#1c1829',
        bgColor3: '#7c2440',
        textColor: '#ffffff',
        mutedColor: '#e2e8f0',
        accentColor: '#fda4af',
        cardColor: '#0f1018',
        borderColor: '#fda4af'
    },
    {
        id: 'cyber-sky',
        label: 'Deep Ocean Sky',
        bgColor1: '#040b14',
        bgColor2: '#0a2540',
        bgColor3: '#0369a1',
        textColor: '#ffffff',
        mutedColor: '#bae6fd',
        accentColor: '#38bdf8',
        cardColor: '#061322',
        borderColor: '#7dd3fc'
    },
    {
        id: 'amber-noir',
        label: 'Amber Noir',
        bgColor1: '#0c0a09',
        bgColor2: '#1c1917',
        bgColor3: '#78350f',
        textColor: '#fafaf9',
        mutedColor: '#d6d3d1',
        accentColor: '#fbbf24',
        cardColor: '#14110f',
        borderColor: '#fbbf24'
    },
    {
        id: 'slate-mist',
        label: 'Slate Mist (Soft Light)',
        bgColor1: '#d5dee9',
        bgColor2: '#bdcbdc',
        bgColor3: '#9ab0ca',
        textColor: '#0f172a',
        mutedColor: '#334155',
        accentColor: '#1d4ed8',
        cardColor: '#eef3f8',
        borderColor: '#1e293b'
    },
    {
        id: 'warm-sand',
        label: 'Warm Sandstone (Light)',
        bgColor1: '#e4ddd2',
        bgColor2: '#d5cab9',
        bgColor3: '#bfa68a',
        textColor: '#1c1917',
        mutedColor: '#44403c',
        accentColor: '#7c4a21',
        cardColor: '#f3eee6',
        borderColor: '#292524'
    },
    {
        id: 'pure-mono',
        label: 'Pure Monochrome',
        bgColor1: '#050507',
        bgColor2: '#141418',
        bgColor3: '#27272d',
        textColor: '#ffffff',
        mutedColor: '#a1a1aa',
        accentColor: '#e4e4e7',
        cardColor: '#09090d',
        borderColor: '#a1a1aa'
    },
    // One colour three times: the renderer draws these flat, with the site's grain
    {
        id: 'soft-black',
        label: 'Soft Black',
        bgColor1: '#181818',
        bgColor2: '#181818',
        bgColor3: '#181818',
        textColor: '#ffffff',
        mutedColor: '#bfcbdd',
        accentColor: '#b4c9e4',
        cardColor: '#101010',
        borderColor: '#ffffff'
    },
    {
        id: 'soft-paper',
        label: 'Soft Paper (Light)',
        bgColor1: '#dfe1e6',
        bgColor2: '#dfe1e6',
        bgColor3: '#dfe1e6',
        textColor: '#15181e',
        mutedColor: '#3f4651',
        accentColor: '#2f4a73',
        cardColor: '#f0f1f4',
        borderColor: '#15181e'
    }
];

export interface OgSizePresetSpec {
    id: OgSizePresetId;
    label: string;
    width: number;
    height: number;
    note: string;
}

export const OG_SIZE_PRESETS: OgSizePresetSpec[] = [
    {
        id: 'og-standard',
        label: '1200 × 630 · Universal OG (1.91:1)',
        width: 1200,
        height: 630,
        note: 'Facebook, LinkedIn, Discord, Slack, iMessage'
    },
    {
        id: 'twitter-large',
        label: '1200 × 675 · X / Twitter Large (16:9)',
        width: 1200,
        height: 675,
        note: 'X summary_large_image native ratio'
    },
    {
        id: 'github-social',
        label: '1280 × 640 · GitHub Social Preview (2:1)',
        width: 1280,
        height: 640,
        note: 'GitHub repository social card'
    },
    {
        id: 'linkedin-link',
        label: '1200 × 627 · LinkedIn Link Card',
        width: 1200,
        height: 627,
        note: 'LinkedIn exact link preview spec'
    },
    {
        id: 'square-1-1',
        label: '1200 × 1200 · Square 1:1 (Zero Crop)',
        width: 1200,
        height: 1200,
        note: 'Survives compact thumbnails without side crop'
    },
    {
        id: 'custom',
        label: 'Custom Dimensions',
        width: 1200,
        height: 630,
        note: 'Manual W × H'
    }
];

export interface OgTemplateSpec {
    id: OgTemplateId;
    name: string;
    tag: string;
    description: string;
}

export const OG_TEMPLATES: OgTemplateSpec[] = [
    {
        id: 'center-hero',
        name: 'Center-Safe Editorial',
        tag: 'Zero Crop',
        description: 'Everything centered inside the inner safe box. Immune to LinkedIn/mobile side clipping.'
    },
    {
        id: 'painterly-glass',
        name: 'Painterly Glass Card',
        tag: 'Signature',
        description: 'Frosted glass panel with crisp corner accents over painterly strokes & film grain.'
    },
    {
        id: 'portrait-card',
        name: 'Portfolio / Speaker Card',
        tag: 'LinkedIn Fix',
        description: 'Safe-framed headshot + bold headline + domain. Keeps portrait & logo away from edges.'
    },
    {
        id: 'terminal-dev',
        name: 'Developer Terminal',
        tag: 'CLI / OSS',
        description: 'Clean dark terminal window centered inside safe margins with syntax-styled headline.'
    },
    {
        id: 'split-mockup',
        name: 'SaaS Product Showcase',
        tag: 'Launch',
        description: 'Left typography column paired with a stylized UI preview card on the right.'
    },
    {
        id: 'editorial-blog',
        name: 'Blog & Article',
        tag: 'Writing',
        description: 'Top category pill, large editorial headline, and bottom author/date metadata bar.'
    },
    {
        id: 'release-notes',
        name: 'Changelog / Release',
        tag: 'v1.0.0',
        description: 'Version pill, release headline, and structured feature highlight pills.'
    },
    {
        id: 'bento-swiss',
        name: 'Swiss Bento Grid',
        tag: 'Geometric',
        description: 'High-contrast modular bento cells inside the safe margin.'
    }
];
