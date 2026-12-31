/**
 * Animations follow the system until the button is pressed; that choice is then saved. Stylesheets go by
 * `data-motion` on the root, never by the media query, and scripts by `reducedMotion` in dom.ts.
 */
import { readText, writeText } from './storage';

const KEY = 'everything:motion:v1';

export function initMotion(): void {
    const button = document.getElementById('btn-motion');
    const system = window.matchMedia('(prefers-reduced-motion: reduce)');
    // Kept here too, so that a choice holds for this visit when it cannot be saved
    let chosen = readText(KEY);

    const apply = (): void => {
        const isOff = chosen === 'off' || (chosen !== 'on' && system.matches);
        document.documentElement.dataset['motion'] = isOff ? 'off' : 'on';
        const next = isOff ? 'Turn animations on' : 'Turn animations off';
        button?.setAttribute('aria-label', next);
        button?.setAttribute('title', next);
    };

    apply();
    system.addEventListener('change', apply);
    button?.addEventListener('click', () => {
        chosen = document.documentElement.dataset['motion'] === 'off' ? 'on' : 'off';
        writeText(KEY, chosen);
        apply();
    });
}
