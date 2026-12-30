/** Follows the system until the button is pressed; that choice is then saved. The colours are in variables.css. */
import { readText, writeText } from './storage';

const KEY = 'everything:theme:v1';

export function initTheme(): void {
    const button = document.getElementById('btn-theme');

    const apply = (light: boolean): void => {
        document.documentElement.dataset['theme'] = light ? 'light' : 'dark';
        // The button shows and names what pressing it gives
        const next = light ? 'Dark mode' : 'Light mode';
        button?.setAttribute('aria-label', next);
        button?.setAttribute('title', next);
        // One tag per system setting; a choice made here overrules both
        document.querySelectorAll('meta[name="theme-color"]').forEach(meta => {
            meta.setAttribute('content', getComputedStyle(document.body).backgroundColor);
        });
    };

    const system = window.matchMedia('(prefers-color-scheme: light)');
    // Kept here too, so that a choice holds for this visit when it cannot be saved
    let chosen = readText(KEY);
    const followSystem = (): void => {
        if (chosen !== 'light' && chosen !== 'dark') apply(system.matches);
        else apply(chosen === 'light');
    };

    followSystem();
    system.addEventListener('change', followSystem);
    button?.addEventListener('click', () => {
        const light = document.documentElement.dataset['theme'] !== 'light';
        chosen = light ? 'light' : 'dark';
        writeText(KEY, chosen);
        if ('startViewTransition' in document) {
            // Crossfades; a second press during the fade skips the rest of it, which is not an error
            document
                .startViewTransition(() => {
                    apply(light);
                })
                .ready.catch(() => undefined);
        } else apply(light);
    });
}
