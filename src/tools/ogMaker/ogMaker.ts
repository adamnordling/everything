import type { OgMakerState, OgSocialPreviewPlatform } from './types';

export interface OgStarterPreset {
    id: string;
    label: string;
    patch: Partial<OgMakerState>;
}

export const OG_STARTER_PRESETS: OgStarterPreset[] = [
    {
        id: 'everything-suite',
        label: 'Everything Suite',
        patch: {
            template: 'painterly-glass',
            paletteId: 'cobalt-sandstone',
            bgKind: 'painterly',
            bgColor1: '#0e2144',
            bgColor2: '#1b4996',
            bgColor3: '#94714e',
            textColor: '#ffffff',
            mutedColor: '#dbe4f0',
            accentColor: '#b4c9e4',
            cardColor: '#080d19',
            borderColor: '#ffffff',
            safeGuide: 'universal',
            eyebrow: 'LOCAL-FIRST · ZERO TELEMETRY',
            headline: 'Everything: *Developer* & Utility Suite',
            subtitle: 'Image & PDF WASM converter, SHA & CSP studio, flashcards, Brain Gym & Windows playbook.',
            brandName: 'Everything',
            domain: 'everything.adamnordling.se',
            metaTag: 'Open Source',
            tagsCsv: 'WebAssembly, TypeScript, Privacy',
            iconPreset: 'everything',
            glassEnabled: true,
            glassOpacity: 36,
            glassRadius: 14,
            pattern: 'dots',
            patternOpacity: 18
        }
    },
    {
        id: 'screenshot-hero',
        label: 'Screenshot Glass',
        patch: {
            template: 'painterly-glass',
            paletteId: 'cobalt-sandstone',
            bgKind: 'painterly',
            bgImageFit: 'inset',
            bgImageOpacity: 50,
            bgImageScale: 100,
            bgImagePosY: 0,
            bgImageBlur: 3,
            bgImageDim: 32,
            safeGuide: 'universal',
            eyebrow: 'LOCAL-FIRST WORKSTATION',
            headline: 'Everything: *Developer* & Utility Suite',
            subtitle: 'Chronometry, hardware telemetry, converters, flashcards & cognitive drills in one place.',
            brandName: 'Everything',
            domain: 'everything.adamnordling.se',
            metaTag: 'Zero Telemetry',
            tagsCsv: 'Dashboard, WASM, TypeScript',
            iconPreset: 'everything',
            glassEnabled: true,
            glassOpacity: 56,
            glassRadius: 14
        }
    },
    {
        id: 'portfolio',
        label: 'Portfolio Card',
        patch: {
            template: 'portrait-card',
            safeGuide: 'linkedin',
            eyebrow: 'PORTFOLIO · SOFTWARE ENGINEER',
            headline: 'Adam *Nordling*',
            subtitle: 'Building fast, local-first developer tools, secure web systems & clean UI.',
            brandName: 'Everything Suite',
            domain: 'adamnordling.se',
            metaTag: '2026',
            tagsCsv: 'TypeScript, Systems, Security',
            iconPreset: 'everything',
            glassEnabled: true
        }
    },
    {
        id: 'cli-oss',
        label: 'CLI / Open Source',
        patch: {
            template: 'terminal-dev',
            safeGuide: 'universal',
            eyebrow: 'npx create-fast-app@latest',
            headline: 'Zero-config *build tool* for modern TypeScript',
            subtitle: 'Sub-millisecond incremental builds with strict tree-shaking and native WASM workers.',
            brandName: 'Open Source',
            domain: 'github.com/adamnordling',
            metaTag: 'MIT License',
            tagsCsv: 'CLI, ESM, Zero Deps',
            iconPreset: 'terminal',
            glassEnabled: true
        }
    },
    {
        id: 'saas-launch',
        label: 'SaaS Launch',
        patch: {
            template: 'split-mockup',
            safeGuide: 'universal',
            eyebrow: 'PRODUCT LAUNCH · V2.0',
            headline: 'Ship faster with *real-time* edge analytics',
            subtitle: 'Zero cookies, sub-20ms global routing, and full GDPR compliance out of the box.',
            brandName: 'CloudPulse',
            domain: 'cloudpulse.dev',
            metaTag: 'Free Tier',
            tagsCsv: 'Edge, API, Analytics',
            iconPreset: 'sparkles',
            glassEnabled: true
        }
    },
    {
        id: 'blog-post',
        label: 'Engineering Blog',
        patch: {
            template: 'editorial-blog',
            safeGuide: 'universal',
            eyebrow: 'ENGINEERING DEEP DIVE',
            headline: 'Why *Zero-Copy I/O* and Arena Allocators Matter',
            subtitle: 'Eliminating syscalls, GC pauses, and cache-line false sharing in high-throughput backends.',
            brandName: 'Adam Nordling',
            domain: 'adamnordling.se/blog',
            metaTag: '8 min read',
            tagsCsv: 'Systems, Performance, Linux',
            iconPreset: 'code',
            glassEnabled: false
        }
    }
];

function escapeAttr(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function getExportExtension(format: OgMakerState['exportFormat']): string {
    if (format === 'image/webp') return 'webp';
    if (format === 'image/jpeg') return 'jpg';
    return 'png';
}

export function extractDomainHost(urlStr: string, fallback: string): string {
    try {
        const parsed = new URL(urlStr.trim());
        return parsed.hostname.replace(/^www\./, '') || fallback;
    } catch {
        return fallback || 'example.com';
    }
}

export function buildOgMetaTagsHtml(state: OgMakerState): string {
    const title = state.ogTitle.trim() || state.headline.replace(/\*/g, '').trim();
    const desc = state.ogDescription.trim() || state.subtitle.trim();
    const imgUrl = state.ogImageUrl.trim() || 'https://example.com/og-image.png';
    const alt = state.ogImageAlt.trim() || title;
    const url = state.ogUrl.trim() || 'https://example.com/';
    const siteName = state.ogSiteName.trim() || state.brandName.trim();
    const outW = state.width * state.exportScale;
    const outH = state.height * state.exportScale;
    const twitterHandle = state.twitterHandle.trim();

    const lines: string[] = [
        `<!-- Primary Meta -->`,
        `<title>${escapeHtml(title)}</title>`,
        `<meta name="description" content="${escapeAttr(desc)}" />`,
        ``,
        `<!-- Open Graph / LinkedIn / Facebook / Discord / Slack -->`,
        `<meta property="og:site_name" content="${escapeAttr(siteName)}" />`,
        `<meta property="og:title" content="${escapeAttr(title)}" />`,
        `<meta property="og:description" content="${escapeAttr(desc)}" />`,
        `<meta property="og:type" content="${state.ogType}" />`,
        `<meta property="og:url" content="${escapeAttr(url)}" />`,
        `<meta property="og:locale" content="${escapeAttr(state.ogLocale.trim() || 'en_US')}" />`,
        `<meta property="og:image" content="${escapeAttr(imgUrl)}" />`,
        `<meta property="og:image:secure_url" content="${escapeAttr(imgUrl)}" />`,
        `<meta property="og:image:type" content="${state.exportFormat}" />`,
        `<meta property="og:image:width" content="${outW}" />`,
        `<meta property="og:image:height" content="${outH}" />`,
        `<meta property="og:image:alt" content="${escapeAttr(alt)}" />`,
        ``,
        `<!-- Twitter / X -->`,
        `<meta name="twitter:card" content="${state.twitterCard}" />`
    ];

    if (twitterHandle) {
        lines.push(`<meta name="twitter:site" content="${escapeAttr(twitterHandle)}" />`);
        lines.push(`<meta name="twitter:creator" content="${escapeAttr(twitterHandle)}" />`);
    }

    lines.push(
        `<meta name="twitter:title" content="${escapeAttr(title)}" />`,
        `<meta name="twitter:description" content="${escapeAttr(desc)}" />`,
        `<meta name="twitter:image" content="${escapeAttr(imgUrl)}" />`,
        `<meta name="twitter:image:alt" content="${escapeAttr(alt)}" />`
    );

    return lines.join('\n');
}

export function renderSocialFeedPreview(
    platform: OgSocialPreviewPlatform,
    state: OgMakerState,
    previewUrl: string
): string {
    const title = escapeHtml(state.ogTitle.trim() || state.headline.replace(/\*/g, '').trim() || 'Untitled Page');
    const desc = escapeHtml(state.ogDescription.trim() || state.subtitle.trim());
    const host = escapeHtml(extractDomainHost(state.ogUrl, state.domain));
    const siteName = escapeHtml(state.ogSiteName.trim() || state.brandName.trim() || host);
    const imgSrc = previewUrl || '';

    if (platform === 'linkedin') {
        return `
            <div class="og-feed-card og-feed-linkedin">
                <div class="og-feed-img-box ratio-191">
                    ${imgSrc ? `<img src="${imgSrc}" alt="LinkedIn feed preview" />` : ''}
                </div>
                <div class="og-feed-meta">
                    <div class="og-feed-title">${title}</div>
                    <div class="og-feed-host">${host}</div>
                </div>
            </div>
            <p class="og-feed-note font-mono">
                LinkedIn crops featured &amp; mobile link cards slightly at the left/right edges (~10–12%). Keep
                portraits and text inside the green LinkedIn Safe Zone guide.
            </p>
        `;
    }

    if (platform === 'twitter') {
        const isSmall = state.twitterCard === 'summary';
        return `
            <div class="og-feed-card og-feed-twitter ${isSmall ? 'is-summary' : ''}">
                <div class="og-feed-img-box ${isSmall ? 'ratio-square' : 'ratio-169'}">
                    ${imgSrc ? `<img src="${imgSrc}" alt="X / Twitter preview" />` : ''}
                </div>
                <div class="og-feed-meta">
                    <div class="og-feed-host">${host}</div>
                    <div class="og-feed-title">${title}</div>
                    ${isSmall && desc ? `<div class="og-feed-desc">${desc}</div>` : ''}
                </div>
            </div>
            <p class="og-feed-note font-mono">
                X / Twitter (${state.twitterCard}) displays ${isSmall ? 'a 1:1 cropped square thumbnail' : 'a 16:9 card with a domain pill overlay'}.
            </p>
        `;
    }

    if (platform === 'discord') {
        return `
            <div class="og-feed-card og-feed-discord" style="border-left-color: ${escapeAttr(state.accentColor)};">
                <div class="og-feed-site">${siteName}</div>
                <div class="og-feed-title is-link">${title}</div>
                <div class="og-feed-desc">${desc}</div>
                <div class="og-feed-img-box ratio-191 is-rounded">
                    ${imgSrc ? `<img src="${imgSrc}" alt="Discord embed preview" />` : ''}
                </div>
            </div>
            <p class="og-feed-note font-mono">
                Discord renders full uncropped aspect ratio inside a 400px-wide embed container.
            </p>
        `;
    }

    if (platform === 'slack') {
        return `
            <div class="og-feed-card og-feed-slack">
                <div class="og-feed-site">${siteName}</div>
                <div class="og-feed-title is-link">${title}</div>
                <div class="og-feed-desc">${desc}</div>
                <div class="og-feed-img-box ratio-191 is-rounded">
                    ${imgSrc ? `<img src="${imgSrc}" alt="Slack unfurl preview" />` : ''}
                </div>
            </div>
            <p class="og-feed-note font-mono">
                Slack caps unfurl image height and hides descriptions if the title exceeds ~100 chars.
            </p>
        `;
    }

    return `
        <div class="og-feed-card og-feed-whatsapp">
            <div class="og-feed-img-box ratio-191">
                ${imgSrc ? `<img src="${imgSrc}" alt="WhatsApp link preview" />` : ''}
            </div>
            <div class="og-feed-meta">
                <div class="og-feed-title">${title}</div>
                <div class="og-feed-desc">${desc}</div>
                <div class="og-feed-host">${host}</div>
            </div>
        </div>
        <p class="og-feed-note font-mono">
            WhatsApp &amp; iMessage prefer PNG/JPEG under 5 MB (ideal under 1 MB) for instant thumbnail caching.
        </p>
    `;
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement | null> {
    if (!src) return Promise.resolve(null);
    return new Promise(resolve => {
        const img = new Image();
        img.onload = (): void => {
            resolve(img);
        };
        img.onerror = (): void => {
            resolve(null);
        };
        img.src = src;
    });
}

export function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob | null> {
    return new Promise(resolve => {
        canvas.toBlob(
            blob => {
                resolve(blob);
            },
            mime,
            mime === 'image/png' ? undefined : Math.max(0.1, Math.min(1, quality / 100))
        );
    });
}
