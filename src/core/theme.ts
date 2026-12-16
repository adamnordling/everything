/** Dark is the default; light is the choice that gets saved. The colours of each are in variables.css. */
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
        document
            .querySelector('meta[name="theme-color"]')
            ?.setAttribute('content', light ? '#bebebb' : '#181818');
    };

    apply(readText(KEY) === 'light');
    button?.addEventListener('click', () => {
        const light = document.documentElement.dataset['theme'] !== 'light';
        writeText(KEY, light ? 'light' : 'dark');
        apply(light);
    });
}
