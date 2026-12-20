/** Colours for the chroma names the wiki lists. The wiki gives names, not colours, so these are close, not exact. */
const NAMED: Record<string, string> = {
    amethyst: '#9b59d0',
    aquamarine: '#5fd3d0',
    catseye: '#c9b23a',
    citrine: '#e8c12b',
    emerald: '#1fb36b',
    granite: '#8a8f98',
    moonstone: '#c8d3e6',
    obsidian: '#2b2b33',
    pearl: '#f1ece6',
    peridot: '#9ccc3d',
    'rose quartz': '#f4a3c0',
    ruby: '#d1344b',
    sapphire: '#2f6fdb',
    tanzanite: '#5b5bd6',
    topaz: '#f0932b',
    turquoise: '#1fc7c0',
    bronze: '#b0703c',
    silver: '#b8c2cc',
    gold: '#e2b53a',
    platinum: '#4fc3b6',
    diamond: '#6fb7f5',
    master: '#b66ad6',
    grandmaster: '#d65a5a',
    challenger: '#f0c75e',
    aureate: '#d4af37',
    elite: '#c9a24a'
};

/** A colour for a chroma: the known one, or one that is always the same for the same name. */
export function chromaColor(name: string): string {
    const known = NAMED[name.trim().toLowerCase()];
    if (known) return known;
    let hue = 0;
    for (const char of name) hue = (hue * 31 + (char.codePointAt(0) ?? 0)) % 360;
    return `hsl(${String(hue)} 60% 55%)`;
}
