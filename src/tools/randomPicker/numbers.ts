import { copyText } from '../../core/dom';
import { randRange, sample } from '../../core/rng';
import { initStrip } from '../../core/scrollStrip';
import { button, el } from './ui';

interface Preset {
    name: string;
    main: [number, number, number];
    bonus?: [number, number, number];
}

const PRESETS: Preset[] = [
    { name: 'Euromillions', main: [5, 1, 50], bonus: [2, 1, 12] },
    { name: 'Powerball', main: [5, 1, 69], bonus: [1, 1, 26] },
    { name: 'Mega Millions', main: [5, 1, 70], bonus: [1, 1, 25] },
    { name: 'Lotto 6/49', main: [6, 1, 49] },
    { name: 'Keno', main: [10, 1, 80] }
];

export function mountNumbers(host: HTMLElement): void {
    const card = el('div', 'rp-card rp-controls');
    const fields = el('div', 'rp-row');
    const mk = (label: string, value: number): HTMLInputElement => {
        const wrap = el('label', 'rp-field');
        const input = el('input', 'input-field');
        input.type = 'number';
        input.value = String(value);
        input.inputMode = 'numeric';
        wrap.append(el('span', '', label), input);
        fields.appendChild(wrap);
        return input;
    };
    const min = mk('From', 1);
    const max = mk('To', 100);
    const count = mk('How many', 1);
    const opts = el('div', 'rp-row');
    const checkbox = (label: string, checked: boolean): HTMLInputElement => {
        const wrap = el('label', 'feature-toggle-label');
        const cb = el('input', 'task-check-custom');
        cb.type = 'checkbox';
        cb.checked = checked;
        wrap.append(cb, el('span', '', label));
        opts.appendChild(wrap);
        return cb;
    };
    const unique = checkbox('No repeats', true);
    const sorted = checkbox('Sort results', false);

    const out = el('div', 'rp-card rp-table');
    const big = el('div', 'rp-numbers');
    const note = el('p', 'rp-muted');
    const copyBtn = button('Copy', 'btn-action-pill', () => {
        copyText(last, copyBtn);
    });
    let last = '';

    const show = (main: number[], bonus: number[] = []): void => {
        big.replaceChildren(
            ...main.map((n, i) => ball(n, 'rp-ball', i)),
            ...(bonus.length ? [el('span', 'rp-plus', '+')] : []),
            ...bonus.map((n, i) => ball(n, 'rp-ball is-bonus', i + main.length))
        );
        last = bonus.length ? `${main.join(', ')} + ${bonus.join(', ')}` : main.join(', ');
    };
    const ball = (n: number, cls: string, i: number): HTMLElement => {
        const b = el('span', cls, String(n));
        b.style.animationDelay = `${i * 60}ms`;
        return b;
    };

    const generate = (): void => {
        const lo = Math.floor(Number(min.value));
        const hi = Math.floor(Number(max.value));
        const n = Math.floor(Number(count.value));
        if (![lo, hi, n].every(Number.isFinite) || lo > hi || n < 1) {
            note.textContent = 'Check the range: "From" must not be above "To", and you need at least 1 number.';
            return;
        }
        if (hi - lo > 1_000_000_000 || n > 1000) {
            note.textContent = 'Keep the range under a billion and ask for at most 1000 numbers.';
            return;
        }
        if (unique.checked && n > hi - lo + 1) {
            note.textContent = `Only ${hi - lo + 1} different numbers exist in that range. Turn off "No repeats" or widen it.`;
            return;
        }
        note.textContent = '';
        const list = unique.checked ? sample(lo, hi, n) : Array.from({ length: n }, () => randRange(lo, hi));
        if (sorted.checked) list.sort((a, b) => a - b);
        show(list);
    };

    const lotto = el('div', 'rp-chips rp-row-strip scroll-strip');
    for (const p of PRESETS) {
        lotto.appendChild(
            button(p.name, 'rp-chip', () => {
                const main = sample(p.main[1], p.main[2], p.main[0]).sort((a, b) => a - b);
                const bonus = p.bonus ? sample(p.bonus[1], p.bonus[2], p.bonus[0]).sort((a, b) => a - b) : [];
                show(main, bonus);
                note.textContent = `${p.name}: every combination is equally likely. For fun only; this does not change your odds.`;
            })
        );
    }

    card.append(
        el('span', 'rp-label-top', 'NUMBER GENERATOR'),
        fields,
        opts,
        button('Generate', 'btn-action-primary', generate),
        el('span', 'rp-label-top', 'LOTTERY QUICK PICK'),
        lotto
    );
    out.append(big, note, copyBtn);
    host.append(card, out);
    initStrip(lotto);
    big.appendChild(el('span', 'rp-muted', 'Your numbers appear here.'));
}
