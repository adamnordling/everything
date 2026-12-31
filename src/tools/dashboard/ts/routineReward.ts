// The reward for finishing the routine: confetti, and the number of days in a row.
import { localDateKey } from '../../../core/dates';
import { reducedMotion } from '../../../core/dom';
import type { RoutineHabit } from './tasks';

const PIECES = 70;
const COLOURS = ['mint', 'amber', 'sky', 'rose', 'violet'];

/** Days in a row, ending today, with every routine of that day done. A routine added later does not count before. */
export function routineStreak(habits: RoutineHabit[], today = new Date()): number {
    const day = new Date(today);
    let streak = 0;
    for (;;) {
        const key = localDateKey(day);
        const existing = habits.filter(habit => Object.keys(habit.history).some(k => k <= key));
        if (existing.length === 0 || !existing.every(habit => habit.history[key])) return streak;
        streak++;
        day.setDate(day.getDate() - 1);
    }
}

/** A burst of confetti out of `origin`; none for those who ask for less motion. */
export function burstConfetti(origin: HTMLElement): void {
    if (reducedMotion()) return;
    const box = origin.getBoundingClientRect();
    const layer = document.createElement('div');
    layer.className = 'routine-confetti';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.left = `${box.left + box.width / 2}px`;
    layer.style.top = `${box.top}px`;

    for (let i = 0; i < PIECES; i++) {
        const piece = document.createElement('i');
        piece.style.background = `var(--accent-${COLOURS[i % COLOURS.length] as string})`;
        piece.style.setProperty('--x', `${(Math.random() - 0.5) * 340}px`);
        piece.style.setProperty('--up', `${-60 - Math.random() * 200}px`);
        piece.style.setProperty('--turn', `${(Math.random() - 0.5) * 900}deg`);
        piece.style.animationDelay = `${Math.random() * 0.12}s`;
        layer.append(piece);
    }

    document.body.append(layer);
    window.setTimeout(() => {
        layer.remove();
    }, 1800);
}
