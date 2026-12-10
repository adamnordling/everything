import { initAmbientBackground, type AmbientPalette } from './ambientBg';

/** Same painting as ambientBg, in black and charcoal */
const CHARCOAL: AmbientPalette = {
    base: '#0c0c0f',
    anchor: '#141418',
    strokes: ['#202026', '#2b2b32', '#34343c', '#17171b'],
    shadows: ['#000000', '#060608'],
    accents: ['#47403a', '#524a43', '#38332f'],
    wisp: '#8f8f99'
};

/** Surfaces that are tinted navy in variables.css, so nothing stays blue on top */
const SURFACES: Record<string, string> = {
    '--bg-canvas': '#0c0c0f',
    '--bg-surface': 'rgba(10, 10, 12, 0.38)',
    '--bg-glass-strong': 'rgba(10, 10, 12, 0.86)'
};

export function initAmbientBackground2(): void {
    for (const [name, value] of Object.entries(SURFACES)) {
        document.documentElement.style.setProperty(name, value);
    }
    initAmbientBackground(CHARCOAL);
}
