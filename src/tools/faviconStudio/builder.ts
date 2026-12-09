export type IconId =
    'bolt' | 'star' | 'heart' | 'code' | 'terminal' | 'globe' | 'box' | 'check' | 'shield' | 'play' | 'home' | 'layers';

export type BgType = 'solid' | 'gradient' | 'none';

export interface DesignState {
    mode: 'text' | 'icon';
    text: string;
    icon: IconId;
    bgType: BgType;
    bg1: string;
    bg2: string;
    angle: number;
    fg: string;
    /** Corner radius as % of the canvas (0 = square, 50 = circle). */
    radius: number;
    /** Glyph size as % of the canvas. */
    glyphSize: number;
    weight: '600' | '700' | '800' | '900';
    strokeWidth: number;
}

/** Feather-style 24×24 stroke glyphs, so the exported SVG has no font dependency. */
export const ICONS: Record<IconId, { label: string; body: string }> = {
    bolt: { label: 'Bolt', body: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>' },
    star: {
        label: 'Star',
        body: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>'
    },
    heart: {
        label: 'Heart',
        body: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>'
    },
    code: { label: 'Code', body: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>' },
    terminal: {
        label: 'Terminal',
        body: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>'
    },
    globe: {
        label: 'Globe',
        body: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>'
    },
    box: {
        label: 'Cube',
        body: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>'
    },
    check: { label: 'Check', body: '<polyline points="20 6 9 17 4 12"/>' },
    shield: { label: 'Shield', body: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>' },
    play: { label: 'Play', body: '<polygon points="6 3 20 12 6 21 6 3"/>' },
    home: {
        label: 'Home',
        body: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>'
    },
    layers: {
        label: 'Layers',
        body: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>'
    }
};

export const PRESETS: { label: string; bg1: string; bg2: string; fg: string }[] = [
    { label: 'Indigo', bg1: '#6366f1', bg2: '#8b5cf6', fg: '#ffffff' },
    { label: 'Emerald', bg1: '#10b981', bg2: '#059669', fg: '#ffffff' },
    { label: 'Sunset', bg1: '#f97316', bg2: '#ec4899', fg: '#ffffff' },
    { label: 'Sky', bg1: '#38bdf8', bg2: '#2563eb', fg: '#ffffff' },
    { label: 'Slate', bg1: '#1e293b', bg2: '#0f172a', fg: '#e2e8f0' },
    { label: 'Mono', bg1: '#ffffff', bg2: '#e5e7eb', fg: '#111827' }
];

export const DEFAULT_DESIGN: DesignState = {
    mode: 'text',
    text: 'E',
    icon: 'bolt',
    bgType: 'gradient',
    bg1: '#6366f1',
    bg2: '#8b5cf6',
    angle: 135,
    fg: '#ffffff',
    radius: 22,
    glyphSize: 62,
    weight: '800',
    strokeWidth: 2.25
};

const VIEW = 512;

function escapeXml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Builds a self-contained 512×512 SVG favicon from the designer state. */
export function buildDesignSvg(d: DesignState): string {
    const r = (VIEW * d.radius) / 100;
    let defs = '';
    let fill = d.bg1;
    if (d.bgType === 'gradient') {
        defs = `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="0" gradientTransform="rotate(${d.angle} .5 .5)"><stop offset="0" stop-color="${d.bg1}"/><stop offset="1" stop-color="${d.bg2}"/></linearGradient></defs>`;
        fill = 'url(#bg)';
    }
    const bg = d.bgType === 'none' ? '' : `<rect width="${VIEW}" height="${VIEW}" rx="${r}" fill="${fill}"/>`;

    let glyph: string;
    const px = (VIEW * d.glyphSize) / 100;
    if (d.mode === 'icon') {
        const offset = (VIEW - px) / 2;
        glyph = `<g transform="translate(${offset} ${offset}) scale(${px / 24})" fill="none" stroke="${d.fg}" stroke-width="${d.strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${ICONS[d.icon].body}</g>`;
    } else {
        const text = escapeXml(d.text.trim() || 'A');
        // Shrink long labels so 2–3 characters stay inside the canvas.
        const fontSize = px / Math.max(1, text.length * 0.62 + 0.38);
        glyph = `<text x="${VIEW / 2}" y="${VIEW / 2}" dy=".35em" text-anchor="middle" font-family="system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif" font-weight="${d.weight}" font-size="${fontSize.toFixed(1)}" fill="${d.fg}">${text}</text>`;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW} ${VIEW}" width="${VIEW}" height="${VIEW}">${defs}${bg}${glyph}</svg>`;
}
