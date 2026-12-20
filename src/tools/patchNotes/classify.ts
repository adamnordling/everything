import type { Verdict } from './types';

type LineKind = 'buff' | 'nerf' | 'adjust' | 'fix';

/** Stats where a higher number makes a champion weaker. */
const COSTLY =
    /cooldown|mana cost|energy cost|health cost|\bcosts?\b|cast time|wind-?up|delay|recharge|time to |channel time|damage taken|damage received|incoming damage|self-damage|resource decay/i;
const UP = /\b(increased?|raised|improved|extended|higher)\b/i;
const DOWN = /\b(reduced?|decreased?|lowered|shortened|lower)\b/i;

/** The numbers in a text; a dash between two of them is a range, not a minus sign. */
const numbers = (text: string): number[] =>
    [...text.replace(/(\d)\s*[-–]\s*(?=\d)/g, '$1 ').matchAll(/-?\d+(?:\.\d+)?/g)].map(m => Number(m[0]));
const mean = (values: number[]): number => values.reduce((sum, v) => sum + v, 0) / values.length;

/**
 * What one line of a patch did, judged from its wording: "increased to 20 from 15" or "15 ⇒ 20" is a buff for
 * damage and a nerf for a cooldown. A line with no clear direction, such as a new effect, only counts as a change.
 */
export function classifyLine(line: string): LineKind {
    if (/\bbug ?fix/i.test(line) || /\bfixed (an? |the )?(bug|issue)/i.test(line)) return 'fix';
    let direction = 0;
    const arrow = /^(.*?)(?:⇒|→|=>)(.*)$/s.exec(line);
    const label = arrow?.[1] ?? line;
    if (arrow) {
        const before = numbers(label.replace(/^[^:]*:/, ''));
        const after = numbers(arrow[2] ?? '');
        if (before.length && after.length) direction = Math.sign(mean(after) - mean(before));
    } else if (/\bchanged to\b.+\bfrom\b/i.test(line)) {
        // "Tenacity changed to 0% from +20%"
        const [to, from] = line.split(/\bfrom\b/i);
        const after = numbers((to ?? '').replace(/^.*\bchanged to\b/i, ''));
        const before = numbers(from ?? '');
        if (before.length && after.length) direction = Math.sign(mean(after) - mean(before));
    } else {
        const up = UP.test(line);
        const down = DOWN.test(line);
        if (up !== down) direction = up ? 1 : -1;
    }
    if (!direction) return 'adjust';
    return direction > 0 !== COSTLY.test(label) ? 'buff' : 'nerf';
}

/** What a champion, item or rune became after all its lines: buffs only, nerfs only, both, or neither. */
export function verdictOf(lines: string[]): Verdict {
    const kinds = lines.map(classifyLine);
    const has = (kind: LineKind): boolean => kinds.includes(kind);
    if (has('buff') && has('nerf')) return 'mixed';
    if (has('buff')) return 'buff';
    if (has('nerf')) return 'nerf';
    if (has('adjust')) return 'adjust';
    return has('fix') ? 'fix' : 'adjust';
}
