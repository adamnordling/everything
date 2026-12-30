import { randFloat, randInt, shuffle } from '../../core/rng';
import { initStrip } from '../../core/scrollStrip';
import { reducedMotion } from '../../core/dom';
import { button, confetti, el } from './ui';

const PRESETS: [string, string[]][] = [
    ['Yes / No', ['Yes', 'No']],
    ['Food', ['Pizza', 'Sushi', 'Burgers', 'Tacos', 'Pasta', 'Salad']],
    ['Weekdays', ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']],
    ['1 – 10', Array.from({ length: 10 }, (_, i) => String(i + 1))],
    ['Who pays?', ['Me', 'You', 'Split it']]
];

const MAX_ENTRIES = 60;
const TAU = Math.PI * 2;

const colorOf = (i: number, n: number): string =>
    `hsl(${Math.round((i / n) * 360 + 232) % 360} 62% ${i % 2 === 0 ? 46 : 38}%)`;

export function mountWheel(host: HTMLElement): void {
    const stageCard = el('div', 'rp-card rp-wheel-card');
    const wrap = el('div', 'rp-wheel-wrap');
    const canvas = el('canvas', 'rp-wheel');
    const pointer = el('div', 'rp-pointer');
    wrap.append(canvas, pointer);
    const result = el('div', 'rp-result', 'Spin the wheel');
    const spinBtn = button('SPIN', 'btn-action-primary rp-big', () => void spin());
    stageCard.append(wrap, result, spinBtn);

    const side = el('div', 'rp-card rp-controls');
    const area = el('textarea', 'input-field rp-area');
    area.maxLength = 4000;
    area.spellcheck = false;
    area.setAttribute('aria-label', 'Wheel options, one per line');
    area.value = 'Pizza\nSushi\nBurgers\nTacos';
    const info = el('p', 'rp-muted');
    const presetRow = el('div', 'rp-chips rp-row-strip scroll-strip');
    for (const [name, items] of PRESETS) {
        presetRow.appendChild(
            button(name, 'rp-chip', () => {
                area.value = items.join('\n');
                changed();
            })
        );
    }
    const removeWrap = el('label', 'feature-toggle-label');
    const removeCb = el('input', 'task-check-custom');
    removeCb.type = 'checkbox';
    removeWrap.append(removeCb, el('span', '', 'Remove the winner after each spin'));
    const tools = el('div', 'rp-row');
    tools.append(
        button('Shuffle', 'btn-action-pill', () => {
            area.value = shuffle(entries()).join('\n');
            changed();
        }),
        button('Clear', 'btn-action-pill', () => {
            area.value = '';
            changed();
        })
    );
    const winners = el('ol', 'rp-history');
    side.append(
        el('span', 'rp-label-top', 'OPTIONS (ONE PER LINE)'),
        area,
        info,
        presetRow,
        removeWrap,
        tools,
        el('span', 'rp-label-top', 'PAST RESULTS'),
        winners
    );
    initStrip(presetRow);
    host.append(stageCard, side);

    let rotation = 0;
    let spinning = false;
    let highlight = -1;
    const past: string[] = [];

    function entries(): string[] {
        return area.value
            .split(/\r?\n/)
            .map(s => s.trim())
            .filter(Boolean)
            .slice(0, MAX_ENTRIES);
    }

    function draw(): void {
        const size = Math.max(200, Math.min(560, wrap.clientWidth || 380));
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.floor(size * dpr);
        canvas.height = Math.floor(size * dpr);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, size, size);
        const items = entries();
        const c = size / 2;
        const r = c - 8;
        if (items.length < 2) {
            ctx.fillStyle = 'rgba(255,255,255,0.06)';
            ctx.beginPath();
            ctx.arc(c, c, r, 0, TAU);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            ctx.font = '600 15px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Add at least two options', c, c);
            return;
        }
        const seg = TAU / items.length;
        ctx.save();
        ctx.translate(c, c);
        ctx.rotate(rotation);
        items.forEach((label, i) => {
            const a0 = i * seg;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, r, a0, a0 + seg);
            ctx.closePath();
            ctx.fillStyle = colorOf(i, items.length);
            ctx.fill();
            ctx.strokeStyle = 'rgba(8,13,25,0.55)';
            ctx.lineWidth = 2;
            ctx.stroke();
            if (i === highlight) {
                ctx.fillStyle = 'rgba(255,255,255,0.28)';
                ctx.fill();
            }
            ctx.save();
            ctx.rotate(a0 + seg / 2);
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#fff';
            const fontSize = Math.max(10, Math.min(20, (r * seg) / 2.4, r / 9));
            ctx.font = `700 ${fontSize}px sans-serif`;
            const maxChars = Math.floor((r * 0.72) / (fontSize * 0.58));
            ctx.fillText(label.length > maxChars ? `${label.slice(0, maxChars - 1)}…` : label, r - 16, 0);
            ctx.restore();
        });
        ctx.restore();
        const hub = ctx.createRadialGradient(c, c, 2, c, c, 26);
        hub.addColorStop(0, '#2b3350');
        hub.addColorStop(1, '#0c1226');
        ctx.beginPath();
        ctx.arc(c, c, 24, 0, TAU);
        ctx.fillStyle = hub;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 3;
        ctx.stroke();
    }

    const indexAtPointer = (n: number): number => {
        const a = (((-Math.PI / 2 - rotation) % TAU) + TAU) % TAU;
        return Math.min(n - 1, Math.floor(a / (TAU / n)));
    };

    function changed(): void {
        const n = entries().length;
        info.textContent =
            n > MAX_ENTRIES - 1 ? `${MAX_ENTRIES} options is the maximum.` : `${n} option${n === 1 ? '' : 's'}`;
        spinBtn.disabled = n < 2 || spinning;
        highlight = -1;
        draw();
    }

    async function spin(): Promise<void> {
        const items = entries();
        if (spinning || items.length < 2) return;
        spinning = true;
        spinBtn.disabled = true;
        highlight = -1;
        const n = items.length;
        const winner = randInt(n);
        const seg = TAU / n;
        const jitter = (randFloat() - 0.5) * 0.7;
        const target = -Math.PI / 2 - (winner + 0.5 + jitter) * seg;
        const delta = (((target - rotation) % TAU) + TAU) % TAU;
        const start = rotation;
        const total = delta + TAU * (5 + randInt(4));
        const duration = reducedMotion() ? 600 : 4800 + randInt(1400);
        const t0 = performance.now();
        let lastIdx = indexAtPointer(n);
        result.textContent = '…';
        await new Promise<void>(resolve => {
            const frame = (now: number): void => {
                const t = Math.min(1, (now - t0) / duration);
                rotation = start + total * (1 - (1 - t) ** 4);
                const idx = indexAtPointer(n);
                if (idx !== lastIdx) {
                    lastIdx = idx;
                    pointer.classList.remove('kick');
                    pointer.getBoundingClientRect();
                    pointer.classList.add('kick');
                }
                draw();
                if (t < 1) requestAnimationFrame(frame);
                else resolve();
            };
            requestAnimationFrame(frame);
        });
        rotation %= TAU;
        highlight = winner;
        draw();
        const label = items[winner] as string;
        result.textContent = label;
        result.classList.remove('pop');
        result.getBoundingClientRect();
        result.classList.add('pop');
        confetti(stageCard);
        past.unshift(label);
        past.splice(10);
        winners.replaceChildren(...past.map(p => el('li', '', p)));
        if (removeCb.checked) {
            const rest = items.slice();
            rest.splice(winner, 1);
            area.value = rest.join('\n');
            window.setTimeout(() => {
                highlight = -1;
                changed();
            }, 1400);
        }
        spinning = false;
        spinBtn.disabled = entries().length < 2;
    }

    area.addEventListener('input', changed);
    new ResizeObserver(() => {
        draw();
    }).observe(wrap);
    changed();
}
