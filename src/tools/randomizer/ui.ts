export function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className?: string,
    text?: string
): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

export function button(label: string, className: string, onClick: () => void): HTMLButtonElement {
    const b = el('button', className, label);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
}

export const wait = (ms: number): Promise<void> => new Promise(resolve => window.setTimeout(resolve, ms));

export const reducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Numeric stepper: [-] value [+]. */
export function stepper(
    host: HTMLElement,
    label: string,
    min: number,
    max: number,
    start: number,
    onChange: (v: number) => void
): { get: () => number; set: (v: number) => void } {
    let value = start;
    const wrap = el('div', 'rd-stepper');
    const out = el('span', 'rd-step-val font-mono', String(value));
    const set = (v: number): void => {
        value = Math.max(min, Math.min(max, v));
        out.textContent = String(value);
        onChange(value);
    };
    const minus = button('−', 'btn-action-pill', () => {
        set(value - 1);
    });
    const plus = button('+', 'btn-action-pill', () => {
        set(value + 1);
    });
    minus.setAttribute('aria-label', `Decrease ${label}`);
    plus.setAttribute('aria-label', `Increase ${label}`);
    wrap.append(el('span', 'rd-field-label', label), minus, out, plus);
    host.appendChild(wrap);
    return { get: () => value, set };
}

/** Short confetti burst over `host`. */
export function confetti(host: HTMLElement): void {
    if (reducedMotion()) return;
    const canvas = el('canvas', 'rd-confetti');
    const r = host.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(r.width));
    canvas.height = Math.max(1, Math.floor(r.height));
    host.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        canvas.remove();
        return;
    }
    const colors = ['#818cf8', '#34d399', '#fbbf24', '#f472b6', '#38bdf8', '#fb7185'];
    const parts = Array.from({ length: 90 }, (_, i) => ({
        x: canvas.width / 2,
        y: canvas.height * 0.45,
        vx: (Math.random() - 0.5) * 11,
        vy: -Math.random() * 11 - 3,
        s: 4 + Math.random() * 5,
        c: colors[i % colors.length],
        rot: Math.random() * 6,
        vr: (Math.random() - 0.5) * 0.4
    }));
    const start = performance.now();
    const frame = (now: number): void => {
        const t = now - start;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const p of parts) {
            p.vy += 0.28;
            p.x += p.vx;
            p.y += p.vy;
            p.rot += p.vr;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - t / 1900);
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.c;
            ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6);
            ctx.restore();
        }
        if (t < 1900) requestAnimationFrame(frame);
        else canvas.remove();
    };
    requestAnimationFrame(frame);
}
