import { copyText, el, req } from '../../core/dom';
import './unitConverter.css';
import template from './unitConverterView.html?raw';
import { CATEGORIES, convert, format, parseNumber, type Category, type Unit } from './units';

const RATIOS = ['16:9', '16:10', '21:9', '4:3', '3:2', '1:1', '4:5', '9:16'];
const PX_SIZES = [8, 12, 14, 16, 18, 20, 24, 32, 40, 48, 64];

/** Each sum gets the line's inputs in order. */
const CALCS: Record<string, (n: number[]) => string> = {
    of: ([pct, total]) => format((pct / 100) * total),
    share: ([part, total]) => `${format((part / total) * 100)} %`,
    change: ([from, to]) => `${to >= from ? '+' : ''}${format(((to - from) / Math.abs(from)) * 100)} %`,
    add: ([value, pct]) => format(value * (1 + pct / 100)),
    subtract: ([value, pct]) => format(value * (1 - pct / 100)),
    three: ([a, b, c]) => format((b / a) * c)
};

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

let isInitialized = false;

export function initUnitConverter(): void {
    const stage = document.getElementById('view-tool-unit-converter');
    if (!stage || isInitialized) return;
    isInitialized = true;
    if (!stage.hasChildNodes()) stage.innerHTML = template;

    const input = (id: string): HTMLInputElement => req<HTMLInputElement>(`#${id}`, stage);

    // Tabs
    const tabs = stage.querySelectorAll<HTMLButtonElement>('#uc-tabs button');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.toggle('active', t === tab));
            stage.querySelectorAll<HTMLElement>('[data-pane]').forEach(pane => {
                pane.hidden = pane.dataset['pane'] !== tab.dataset['tab'];
            });
        });
    });

    // Any result can be copied
    stage.addEventListener('click', e => {
        const result = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-copy]') : null;
        const value = result?.dataset['value'];
        if (result && value && value !== '–') copyText(value, result);
    });
    const show = (node: HTMLElement, value: string): void => {
        node.textContent = value;
        node.dataset['value'] = value;
    };

    // ---- Units
    const fromSelect = req<HTMLSelectElement>('#uc-from', stage);
    const toSelect = req<HTMLSelectElement>('#uc-to', stage);
    const all = req('#uc-all', stage);
    const chips = req('#uc-categories', stage);
    let category: Category = CATEGORIES[0];

    const unit = (id: string): Unit => category.units.find(x => x.id === id) ?? category.units[0];

    const renderUnits = (): void => {
        const value = parseNumber(input('uc-value').value);
        const from = unit(fromSelect.value);
        show(req('#uc-result', stage), format(convert(category, value, from, unit(toSelect.value))));
        all.replaceChildren(
            ...category.units
                .filter(x => x !== from)
                .map(x => {
                    const row = el('button', 'uc-row');
                    row.type = 'button';
                    row.dataset['copy'] = '';
                    row.dataset['value'] = format(convert(category, value, from, x));
                    row.append(el('span', undefined, x.name), el('strong', undefined, row.dataset['value']));
                    return row;
                })
        );
    };

    const pickCategory = (next: Category): void => {
        category = next;
        const options = (): HTMLOptionElement[] => next.units.map(x => new Option(x.name, x.id));
        fromSelect.replaceChildren(...options());
        toSelect.replaceChildren(...options());
        fromSelect.value = next.from;
        toSelect.value = next.to;
        chips.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset['id'] === next.id));
        renderUnits();
    };

    for (const c of CATEGORIES) {
        const chip = el('button', 'preset-chip-btn', c.name);
        chip.type = 'button';
        chip.dataset['id'] = c.id;
        chip.addEventListener('click', () => {
            pickCategory(c);
        });
        chips.append(chip);
    }
    input('uc-value').addEventListener('input', renderUnits);
    fromSelect.addEventListener('change', renderUnits);
    toSelect.addEventListener('change', renderUnits);
    req('#uc-swap', stage).addEventListener('click', () => {
        [fromSelect.value, toSelect.value] = [toSelect.value, fromSelect.value];
        renderUnits();
    });
    pickCategory(category);

    // ---- Percent and rule of three
    stage.querySelectorAll<HTMLElement>('[data-calc]').forEach(line => {
        const fields = [...line.querySelectorAll('input')];
        const run = (): void => {
            const result = CALCS[line.dataset['calc'] ?? ''](fields.map(f => parseNumber(f.value)));
            show(req('.uc-result', line), /NaN|Infinity|–/.test(result) ? '–' : result);
        };
        fields.forEach(f => {
            f.addEventListener('input', run);
        });
        run();
    });

    // ---- Aspect ratio: typing one new side fills in the other
    const shape = (): number => parseNumber(input('uc-w').value) / parseNumber(input('uc-h').value);
    const fillSide = (source: 'uc-nw' | 'uc-nh'): void => {
        const value = parseNumber(input(source).value);
        const other = source === 'uc-nw' ? value / shape() : value * shape();
        input(source === 'uc-nw' ? 'uc-nh' : 'uc-nw').value = Number.isFinite(other) ? format(Math.round(other)) : '';
    };
    const renderRatio = (): void => {
        const w = parseNumber(input('uc-w').value);
        const h = parseNumber(input('uc-h').value);
        const whole = Number.isInteger(w) && Number.isInteger(h) && w > 0 && h > 0;
        const divisor = whole ? gcd(w, h) : 1;
        const label = whole ? `${w / divisor}:${h / divisor}` : w > 0 && h > 0 ? `${format(w / h)}:1` : '–';
        show(req('#uc-ratio', stage), label);
        fillSide('uc-nw');
    };
    input('uc-w').addEventListener('input', renderRatio);
    input('uc-h').addEventListener('input', renderRatio);
    input('uc-nw').addEventListener('input', () => {
        fillSide('uc-nw');
    });
    input('uc-nh').addEventListener('input', () => {
        fillSide('uc-nh');
    });
    for (const ratio of RATIOS) {
        const chip = el('button', 'preset-chip-btn', ratio);
        chip.type = 'button';
        // A preset keeps the current width and changes the height to match
        chip.addEventListener('click', () => {
            const [rw, rh] = ratio.split(':').map(Number);
            const width = parseNumber(input('uc-w').value) || 1920;
            input('uc-w').value = format(width);
            input('uc-h').value = format(Math.round((width * rh) / rw));
            renderRatio();
            show(req('#uc-ratio', stage), ratio);
        });
        req('#uc-presets', stage).append(chip);
    }
    renderRatio();

    // ---- px and rem
    const base = (): number => parseNumber(input('uc-base').value);
    const fromPx = (): void => {
        const rem = parseNumber(input('uc-px').value) / base();
        input('uc-rem').value = Number.isFinite(rem) ? format(rem) : '';
    };
    const renderRem = (): void => {
        fromPx();
        req('#uc-rem-table', stage).replaceChildren(
            ...PX_SIZES.map(px => {
                const row = el('button', 'uc-row');
                row.type = 'button';
                row.dataset['copy'] = '';
                const rem = format(px / base());
                row.dataset['value'] = `${rem}rem`;
                row.append(el('span', undefined, `${px} px`), el('strong', undefined, `${rem} rem`));
                return row;
            })
        );
    };
    input('uc-px').addEventListener('input', fromPx);
    input('uc-rem').addEventListener('input', () => {
        const px = parseNumber(input('uc-rem').value) * base();
        input('uc-px').value = Number.isFinite(px) ? format(px) : '';
    });
    input('uc-base').addEventListener('input', renderRem);
    renderRem();
}
