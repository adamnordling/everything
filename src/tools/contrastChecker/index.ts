import { copyText, el, req } from '../../core/dom';
import './contrastChecker.css';
import template from './contrastCheckerView.html?raw';

type Rgb = [number, number, number];

/** WCAG 2 minimum ratios. */
const CHECKS: Array<[string, number]> = [
    ['Normal text AA', 4.5],
    ['Normal text AAA', 7],
    ['Large text AA', 3],
    ['Large text AAA', 4.5],
    ['Icons and borders', 3]
];

const canvas = document.createElement('canvas');
canvas.width = canvas.height = 1;

/** Lets the browser read any CSS colour; a see-through one is painted over `under`. */
function parse(value: string, under: Rgb): Rgb | null {
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const colour = value.trim();
    if (!context || !CSS.supports('color', colour)) return null;
    context.fillStyle = `rgb(${under.join(' ')})`;
    context.fillRect(0, 0, 1, 1);
    context.fillStyle = colour;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return [r, g, b];
}

const hex = (rgb: Rgb): string => `#${rgb.map(v => v.toString(16).padStart(2, '0')).join('')}`;

function hsl([r, g, b]: Rgb): string {
    const max = Math.max(r, g, b) / 255;
    const min = Math.min(r, g, b) / 255;
    const light = (max + min) / 2;
    const delta = max - min;
    let hue = 0;
    if (delta) {
        if (max === r / 255) hue = ((g - b) / 255 / delta + 6) % 6;
        else if (max === g / 255) hue = (b - r) / 255 / delta + 2;
        else hue = (r - g) / 255 / delta + 4;
    }
    const saturation = delta ? delta / (1 - Math.abs(2 * light - 1)) : 0;
    return `hsl(${Math.round(hue * 60)} ${Math.round(saturation * 100)}% ${Math.round(light * 100)}%)`;
}

function luminance(rgb: Rgb): number {
    const [r, g, b] = rgb.map(v => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a: Rgb, b: Rgb): number {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (light + 0.05) / (dark + 0.05);
}

/** The smallest step toward white or black that makes `fg` pass on `bg`. */
function passing(fg: Rgb, bg: Rgb): Rgb | null {
    for (let step = 1; step <= 100; step++) {
        for (const end of [255, 0]) {
            const mixed = fg.map(v => Math.round(v + ((end - v) * step) / 100)) as Rgb;
            if (ratio(mixed, bg) >= 4.5) return mixed;
        }
    }
    return null;
}

let isInitialized = false;

export function initContrastChecker(): void {
    const stage = document.getElementById('view-tool-contrast-checker');
    if (!stage || isInitialized) return;
    isInitialized = true;
    if (!stage.hasChildNodes()) stage.innerHTML = template;

    interface Field {
        text: HTMLInputElement;
        picker: HTMLInputElement;
        eye: HTMLButtonElement;
        formats: HTMLElement;
    }
    const field = (role: 'fg' | 'bg'): Field => {
        const root = req(`[data-role="${role}"]`, stage);
        return {
            text: req<HTMLInputElement>('.cc-text', root),
            picker: req<HTMLInputElement>('input[type="color"]', root),
            eye: req<HTMLButtonElement>('.cc-eye', root),
            formats: req('.cc-formats', root)
        };
    };
    const fg = field('fg');
    const bg = field('bg');
    const preview = req('#cc-preview', stage);
    const fix = req<HTMLButtonElement>('#cc-fix', stage);
    let suggestion = '';

    const formats = (into: HTMLElement, rgb: Rgb): void => {
        into.replaceChildren(
            ...[hex(rgb), `rgb(${rgb.join(' ')})`, hsl(rgb)].map(value => {
                const chip = el('button', 'btn-text-link', value);
                chip.type = 'button';
                chip.addEventListener('click', () => {
                    copyText(value, chip);
                });
                return chip;
            })
        );
    };

    const render = (): void => {
        const back = parse(bg.text.value, [255, 255, 255]);
        const front = back && parse(fg.text.value, back);
        fg.text.setAttribute('aria-invalid', String(!front && !!back));
        bg.text.setAttribute('aria-invalid', String(!back));
        // Half-typed colours keep the last result on screen
        if (!back || !front) return;

        fg.picker.value = hex(front);
        bg.picker.value = hex(back);
        formats(fg.formats, front);
        formats(bg.formats, back);
        preview.style.color = hex(front);
        preview.style.background = hex(back);

        const value = ratio(front, back);
        // Rounded down, so 4.499 is never shown as a passing 4.50
        req('#cc-ratio', stage).textContent = `${(Math.floor(value * 100) / 100).toFixed(2)} : 1`;
        req('#cc-checks', stage).replaceChildren(
            ...CHECKS.map(([name, needed]) => {
                const pass = value >= needed;
                const row = el('div', `cc-check ${pass ? 'is-pass' : 'is-fail'}`);
                row.append(el('span', '', `${name} (${needed}:1)`), el('strong', '', pass ? '✓ Pass' : '✕ Fail'));
                return row;
            })
        );

        const better = value < 4.5 ? passing(front, back) : null;
        suggestion = better ? hex(better) : '';
        fix.hidden = !better;
        fix.textContent = `Use ${suggestion} instead: the closest text colour that passes AA`;
    };

    for (const side of [fg, bg]) {
        side.text.addEventListener('input', render);
        side.picker.addEventListener('input', () => {
            side.text.value = side.picker.value;
            render();
        });
        // Chromium only; the button stays hidden elsewhere
        const Dropper = (window as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper;
        if (!Dropper) continue;
        side.eye.hidden = false;
        side.eye.addEventListener('click', () => {
            void new Dropper()
                .open()
                .then(({ sRGBHex }) => {
                    side.text.value = sRGBHex;
                    render();
                })
                .catch(() => undefined); // Escape cancels the picker
        });
    }
    req('#cc-swap', stage).addEventListener('click', () => {
        [fg.text.value, bg.text.value] = [bg.text.value, fg.text.value];
        render();
    });
    fix.addEventListener('click', () => {
        fg.text.value = suggestion;
        render();
    });
    render();
}
