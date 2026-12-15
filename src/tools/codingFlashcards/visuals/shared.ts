/** The building blocks that the drawings of every deck are made of. */
import type { VisualKind } from '../types';
import { escapeHtml as esc } from '../../../core/dom';

export type Scene = Extract<VisualKind, { type: 'ui-scene' }>['scene'];
export type Diagram = Extract<VisualKind, { type: 'diagram' }>['diagram'];

export function wrapSvg(inner: string, label: string): string {
    return `
        <svg class="cf-visual-svg" viewBox="0 0 320 92" role="img" aria-label="${esc(label)}">
            <rect x="1" y="1" width="318" height="90" rx="8" fill="var(--bg-elevated)" stroke="var(--border-bold)" stroke-width="1"/>
            ${inner}
        </svg>
    `;
}

export function svgPipeline(
    steps: Array<{ title: string; sub?: string | undefined; color?: string | undefined }>,
    label: string
): string {
    const n = steps.length;
    const gap = 14;
    const margin = 12;
    const boxW = Math.floor((320 - margin * 2 - gap * (n - 1)) / n);
    const items = steps.map((st, idx) => {
        const x = margin + idx * (boxW + gap);
        const col = st.color ?? 'var(--accent-brand)';
        const arrow =
            idx < n - 1
                ? `<text x="${x + boxW + gap / 2}" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="800" fill="var(--text-muted)">➔</text>`
                : '';
        return `
            <rect x="${x}" y="20" width="${boxW}" height="52" rx="5" fill="var(--bg-surface)" stroke="${col}"/>
            <text x="${x + boxW / 2}" y="${st.sub ? 42 : 50}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="${n >= 4 ? 8.5 : 9.5}" font-weight="800" fill="${col}">${esc(st.title)}</text>
            ${st.sub ? `<text x="${x + boxW / 2}" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8" fill="var(--text-secondary)">${esc(st.sub)}</text>` : ''}
            ${arrow}
        `;
    });
    return wrapSvg(items.join(''), label);
}

export function svgCompare(
    lTitle: string,
    lSub1: string,
    lSub2: string,
    rTitle: string,
    rSub1: string,
    rSub2: string,
    lCol = 'var(--accent-brand)',
    rCol = 'var(--accent-mint)'
): string {
    return wrapSvg(
        `
        <rect x="14" y="14" width="138" height="64" rx="6" fill="var(--bg-surface)" stroke="${lCol}"/>
        <text x="83" y="32" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="${lCol}">${esc(lTitle)}</text>
        <text x="83" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-primary)">${esc(lSub1)}</text>
        <text x="83" y="64" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8" fill="var(--text-muted)">${esc(lSub2)}</text>
        <text x="160" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="800" fill="var(--text-muted)">vs</text>
        <rect x="168" y="14" width="138" height="64" rx="6" fill="var(--bg-surface)" stroke="${rCol}"/>
        <text x="237" y="32" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="${rCol}">${esc(rTitle)}</text>
        <text x="237" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-primary)">${esc(rSub1)}</text>
        <text x="237" y="64" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8" fill="var(--text-muted)">${esc(rSub2)}</text>
    `,
        `${lTitle} vs ${rTitle}`
    );
}

export function svgSequence(
    leftActor: string,
    rightActor: string,
    msgs: Array<{ dir: 'right' | 'left'; text: string; color?: string }>,
    label: string
): string {
    const rows = msgs.slice(0, 3).map((m, idx) => {
        const y = 26 + idx * 22;
        const col = m.color ?? 'var(--accent-brand)';
        const arrow = m.dir === 'right' ? `${esc(m.text)} ➔` : `← ${esc(m.text)}`;
        return `
            <line x1="86" y1="${y + 4}" x2="234" y2="${y + 4}" stroke="${col}" stroke-width="1.8"/>
            <text x="160" y="${y}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" font-weight="700" fill="${col}">${arrow}</text>
        `;
    });
    return wrapSvg(
        `
        <rect x="14" y="14" width="68" height="64" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
        <text x="48" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--text-primary)">${esc(leftActor)}</text>
        <rect x="238" y="14" width="68" height="64" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
        <text x="272" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--text-primary)">${esc(rightActor)}</text>
        ${rows.join('')}
    `,
        label
    );
}

export function svgTriad(
    items: Array<{ title: string; sub: string; color?: string | undefined }>,
    label: string
): string {
    const cards = items.slice(0, 3).map((it, idx) => {
        const x = 14 + idx * 100;
        const col = it.color ?? 'var(--accent-brand)';
        return `
            <rect x="${x}" y="16" width="92" height="60" rx="5" fill="var(--bg-surface)" stroke="${col}"/>
            <text x="${x + 46}" y="39" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="${col}">${esc(it.title)}</text>
            <text x="${x + 46}" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.2" fill="var(--text-secondary)">${esc(it.sub)}</text>
        `;
    });
    return wrapSvg(cards.join(''), label);
}

export function svgGrid4(
    items: Array<{ title: string; sub: string; color?: string | undefined }>,
    label: string
): string {
    const cells = items.slice(0, 4).map((it, idx) => {
        const colIdx = idx % 2;
        const rowIdx = Math.floor(idx / 2);
        const x = 14 + colIdx * 149;
        const y = 12 + rowIdx * 36;
        const col = it.color ?? 'var(--accent-brand)';
        return `
            <rect x="${x}" y="${y}" width="143" height="32" rx="5" fill="var(--bg-surface)" stroke="${col}"/>
            <text x="${x + 8}" y="${y + 14}" font-family="ui-monospace, monospace" font-size="8.5" font-weight="800" fill="${col}">${esc(it.title)}</text>
            <text x="${x + 8}" y="${y + 26}" font-family="ui-monospace, monospace" font-size="8" fill="var(--text-secondary)">${esc(it.sub)}</text>
        `;
    });
    return wrapSvg(cells.join(''), label);
}

export function renderCursorLine(v: Extract<VisualKind, { type: 'cursor-line' }>): string {
    const mode = v.modeLabel ?? 'NORMAL';
    const modeColor =
        mode === 'INSERT' ? 'var(--accent-mint)' : mode === 'VISUAL' ? 'var(--accent-amber)' : 'var(--accent-brand)';

    const beforeLen = v.before.length;
    const hlLen = v.highlight?.length ?? 0;

    const startX = 16;
    const charW = 7.8;
    const hlX = startX + beforeLen * charW;
    const hlW = Math.max(8, hlLen * charW);
    const afterX = hlX + (v.highlight ? hlLen * charW : 0);

    const cursorX = v.cursorAt === 'start' ? startX : v.cursorAt === 'end' ? afterX + v.after.length * charW : hlX;

    return wrapSvg(
        `
        <rect x="10" y="9" width="64" height="18" rx="4" fill="${modeColor}" opacity="0.18"/>
        <text x="42" y="21.5" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="800" fill="${modeColor}">${esc(mode)}</text>
        <text x="84" y="21.5" font-family="ui-monospace, monospace" font-size="10" fill="var(--text-muted)">${esc(v.promptTag)}</text>
        <line x1="10" y1="33" x2="310" y2="33" stroke="var(--border-subtle)" stroke-width="1"/>
        <rect x="10" y="42" width="300" height="36" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
        ${
            v.highlight
                ? `<rect class="cf-svg-pulse-box" x="${hlX - 1}" y="49" width="${hlW + 2}" height="22" rx="3" fill="${modeColor}" opacity="0.22" stroke="${modeColor}" stroke-width="1"/>`
                : ''
        }
        <text x="${startX}" y="64" font-family="ui-monospace, monospace" font-size="13" fill="var(--text-secondary)">${esc(v.before)}</text>
        ${
            v.highlight
                ? `<text x="${hlX}" y="64" font-family="ui-monospace, monospace" font-size="13" font-weight="700" fill="var(--text-primary)">${esc(v.highlight)}</text>`
                : ''
        }
        <text x="${afterX}" y="64" font-family="ui-monospace, monospace" font-size="13" fill="var(--text-secondary)">${esc(v.after)}</text>
        <rect class="cf-svg-cursor" x="${cursorX}" y="49" width="2.5" height="22" rx="1" fill="${modeColor}"/>
    `,
        v.promptTag
    );
}

/** Keycap row for shortcut and command cards. */
export function svgKeys(keys: string[], caption?: string): string {
    const widths = keys.map(k => Math.max(34, k.length * 8.2 + 20));
    const gap = 16;
    const total = widths.reduce((a, b) => a + b, 0) + gap * (keys.length - 1);
    const scale = Math.min(1, 296 / total);
    let x = (320 - total * scale) / 2;
    const parts = keys.map((k, i) => {
        const w = (widths[i] as number) * scale;
        const cap = `
            <rect x="${x}" y="${caption ? 14 : 24}" width="${w}" height="40" rx="7" fill="var(--bg-surface)" stroke="var(--accent-brand)" stroke-width="1.4"/>
            <rect x="${x + 2}" y="${caption ? 16 : 26}" width="${w - 4}" height="34" rx="5" fill="none" stroke="var(--border-subtle)"/>
            <text x="${x + w / 2}" y="${caption ? 39 : 49}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="${13 * scale}" font-weight="800" fill="var(--text-primary)">${esc(k)}</text>`;
        const plus =
            i < keys.length - 1
                ? `<text x="${x + w + (gap * scale) / 2}" y="${caption ? 39 : 49}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" font-weight="800" fill="var(--text-muted)">+</text>`
                : '';
        x += w + gap * scale;
        return cap + plus;
    });
    if (caption) {
        parts.push(
            `<text x="160" y="78" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-secondary)">${esc(caption)}</text>`
        );
    }
    return wrapSvg(parts.join(''), `Keys: ${keys.join(' ')}`);
}

/** A scene that is only a framed line of text. */
export const labelScene = (text: string) => (): string =>
    wrapSvg(
        `
        <rect class="cf-svg-pulse-box" x="16" y="20" width="288" height="52" rx="6" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
        <text x="160" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--text-primary)">${esc(text)}</text>
    `,
        text
    );

export function splitV(scene: Scene): string {
    const isVertical = scene === 'split-v' || scene === 'tmux-split' || scene === 'win-snap';
    return wrapSvg(
        isVertical
            ? `
            <rect x="18" y="12" width="136" height="68" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
            <rect class="cf-svg-pulse-box" x="166" y="12" width="136" height="68" rx="5" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
            <text x="86" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-muted)">Pane A</text>
            <text x="234" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="var(--accent-brand)">Pane B</text>
        `
            : `
            <rect x="18" y="10" width="284" height="32" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
            <rect class="cf-svg-pulse-box" x="18" y="48" width="284" height="32" rx="5" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
            <text x="160" y="30" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" fill="var(--text-muted)">Top Pane</text>
            <text x="160" y="68" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--accent-brand)">Bottom Split</text>
        `,
        'Split window panes'
    );
}
