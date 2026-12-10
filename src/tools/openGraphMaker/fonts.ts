export interface OgFontSpec {
    id: string;
    label: string;
    family: string;
    googleSpec?: string;
    category: 'Sans' | 'Serif' | 'Mono' | 'System';
}

export const OG_FONTS: OgFontSpec[] = [
    {
        id: 'plus-jakarta',
        label: 'Plus Jakarta Sans',
        family: 'Plus Jakarta Sans',
        googleSpec: 'Plus+Jakarta+Sans:wght@500;600;700;800',
        category: 'Sans'
    },
    {
        id: 'inter',
        label: 'Inter',
        family: 'Inter',
        googleSpec: 'Inter:wght@400;500;600;700;800;900',
        category: 'Sans'
    },
    {
        id: 'roboto',
        label: 'Roboto',
        family: 'Roboto',
        googleSpec: 'Roboto:wght@400;500;700;900',
        category: 'Sans'
    },
    {
        id: 'poppins',
        label: 'Poppins',
        family: 'Poppins',
        googleSpec: 'Poppins:wght@500;600;700;800',
        category: 'Sans'
    },
    {
        id: 'montserrat',
        label: 'Montserrat',
        family: 'Montserrat',
        googleSpec: 'Montserrat:wght@500;600;700;800;900',
        category: 'Sans'
    },
    {
        id: 'open-sans',
        label: 'Open Sans',
        family: 'Open Sans',
        googleSpec: 'Open+Sans:wght@500;600;700;800',
        category: 'Sans'
    },
    {
        id: 'lato',
        label: 'Lato',
        family: 'Lato',
        googleSpec: 'Lato:wght@400;700;900',
        category: 'Sans'
    },
    {
        id: 'manrope',
        label: 'Manrope',
        family: 'Manrope',
        googleSpec: 'Manrope:wght@500;600;700;800',
        category: 'Sans'
    },
    {
        id: 'space-grotesk',
        label: 'Space Grotesk',
        family: 'Space Grotesk',
        googleSpec: 'Space+Grotesk:wght@500;600;700',
        category: 'Sans'
    },
    {
        id: 'outfit',
        label: 'Outfit',
        family: 'Outfit',
        googleSpec: 'Outfit:wght@500;600;700;800',
        category: 'Sans'
    },
    {
        id: 'sora',
        label: 'Sora',
        family: 'Sora',
        googleSpec: 'Sora:wght@500;600;700;800',
        category: 'Sans'
    },
    {
        id: 'dm-sans',
        label: 'DM Sans',
        family: 'DM Sans',
        googleSpec: 'DM+Sans:wght@500;700',
        category: 'Sans'
    },
    {
        id: 'work-sans',
        label: 'Work Sans',
        family: 'Work Sans',
        googleSpec: 'Work+Sans:wght@500;600;700;800',
        category: 'Sans'
    },
    {
        id: 'rubik',
        label: 'Rubik',
        family: 'Rubik',
        googleSpec: 'Rubik:wght@500;600;700;800',
        category: 'Sans'
    },
    {
        id: 'oswald',
        label: 'Oswald (Condensed)',
        family: 'Oswald',
        googleSpec: 'Oswald:wght@500;600;700',
        category: 'Sans'
    },
    {
        id: 'syne',
        label: 'Syne (Bold Display)',
        family: 'Syne',
        googleSpec: 'Syne:wght@600;700;800',
        category: 'Sans'
    },
    {
        id: 'instrument-serif',
        label: 'Instrument Serif',
        family: 'Instrument Serif',
        googleSpec: 'Instrument+Serif:ital@0;1',
        category: 'Serif'
    },
    {
        id: 'playfair',
        label: 'Playfair Display',
        family: 'Playfair Display',
        googleSpec: 'Playfair+Display:wght@600;700;800',
        category: 'Serif'
    },
    {
        id: 'fraunces',
        label: 'Fraunces',
        family: 'Fraunces',
        googleSpec: 'Fraunces:wght@600;700;800',
        category: 'Serif'
    },
    {
        id: 'merriweather',
        label: 'Merriweather',
        family: 'Merriweather',
        googleSpec: 'Merriweather:wght@700;900',
        category: 'Serif'
    },
    {
        id: 'jetbrains-mono',
        label: 'JetBrains Mono',
        family: 'JetBrains Mono',
        googleSpec: 'JetBrains+Mono:wght@500;600;700;800',
        category: 'Mono'
    },
    {
        id: 'fira-code',
        label: 'Fira Code',
        family: 'Fira Code',
        googleSpec: 'Fira+Code:wght@500;600;700',
        category: 'Mono'
    },
    {
        id: 'ibm-plex-mono',
        label: 'IBM Plex Mono',
        family: 'IBM Plex Mono',
        googleSpec: 'IBM+Plex+Mono:wght@500;600;700',
        category: 'Mono'
    },
    {
        id: 'source-code-pro',
        label: 'Source Code Pro',
        family: 'Source Code Pro',
        googleSpec: 'Source+Code+Pro:wght@500;600;700',
        category: 'Mono'
    },
    {
        id: 'system-ui',
        label: 'System UI (Offline)',
        family: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
        category: 'System'
    },
    {
        id: 'system-mono',
        label: 'System Mono (Offline)',
        family: 'ui-monospace, Cascadia Code, Menlo, Consolas, monospace',
        category: 'System'
    }
];

const loadedStylesheets = new Map<string, Promise<void>>();

export function getAllFonts(): OgFontSpec[] {
    return OG_FONTS;
}

export function getFontSpecById(id: string): OgFontSpec {
    return OG_FONTS.find(f => f.id === id) ?? (OG_FONTS[0] as OgFontSpec);
}

export function getCanvasFontCss(fontId: string, weight: number, sizePx: number): string {
    const spec = getFontSpecById(fontId);
    const familyPart =
        spec.category === 'System' ? spec.family : `"${spec.family}", system-ui, -apple-system, sans-serif`;
    return `${weight} ${sizePx}px ${familyPart}`;
}

function injectGoogleFontLink(googleSpec: string): Promise<void> {
    const existing = loadedStylesheets.get(googleSpec);
    if (existing) return existing;

    const promise = new Promise<void>(resolve => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.crossOrigin = 'anonymous';
        link.href = `https://fonts.googleapis.com/css2?family=${googleSpec}&display=swap`;
        const timer = window.setTimeout(resolve, 2200);
        link.onload = (): void => {
            window.clearTimeout(timer);
            resolve();
        };
        link.onerror = (): void => {
            window.clearTimeout(timer);
            resolve();
        };
        document.head.appendChild(link);
    });

    loadedStylesheets.set(googleSpec, promise);
    return promise;
}

export async function ensureFontLoaded(fontId: string, weight: number, sampleText = 'AaBbGg 0123'): Promise<void> {
    const spec = getFontSpecById(fontId);
    if (spec.category === 'System') return;

    if (spec.googleSpec) {
        await injectGoogleFontLink(spec.googleSpec);
    }

    try {
        await Promise.race([
            document.fonts.load(`${weight} 48px "${spec.family}"`, sampleText),
            new Promise<void>(resolve => {
                window.setTimeout(resolve, 1800);
            })
        ]);
        await document.fonts.ready;
    } catch {
        // Fallback gracefully if offline
    }
}
