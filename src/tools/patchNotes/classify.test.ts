import { describe, expect, it } from 'vitest';
import { classifyLine, verdictOf } from './classify';

describe('classifyLine', () => {
    it('reads damage going up as a buff and down as a nerf', () => {
        expect(classifyLine('Base damage increased to 60 from 50.')).toBe('buff');
        expect(classifyLine('AP ratio reduced to 60% AP from 70% AP.')).toBe('nerf');
    });

    it('reads a cooldown or cost going up as a nerf', () => {
        expect(classifyLine('Cooldown increased to 130 seconds from 110.')).toBe('nerf');
        expect(classifyLine('Mana cost reduced to 40 from 50.')).toBe('buff');
    });

    it('compares the numbers around an arrow', () => {
        expect(classifyLine('Damage: 100 - 120 ⇒ 110 - 150')).toBe('buff');
        expect(classifyLine('Damage: 120 - 140 ⇒ 90 - 110')).toBe('nerf');
        expect(classifyLine('Cooldown: 12 ⇒ 14')).toBe('nerf');
    });

    it('reads "changed to X from Y" by the numbers', () => {
        expect(classifyLine('Outgoing damage modifier changed to 0% from +5%.')).toBe('nerf');
        expect(classifyLine('Incoming damage modifier changed to 0% from -5%.')).toBe('nerf');
        expect(classifyLine('Outgoing damage modifier changed to +15% from +5%.')).toBe('buff');
    });

    it('keeps bug fixes and new effects apart', () => {
        expect(classifyLine('Bug Fix: Fixed a bug where the cooldown was refreshed.')).toBe('fix');
        expect(classifyLine('Undocumented / Bug Fix: Tail has proper physics.')).toBe('fix');
        expect(classifyLine('New Effect: Bullet now applies on-hit effects.')).toBe('adjust');
    });
});

describe('verdictOf', () => {
    it('is mixed when there are buffs and nerfs', () => {
        const lines = ['Damage increased to 10 from 8.', 'Cooldown increased to 9 from 8.'];
        expect(verdictOf(lines).verdict).toBe('mixed');
    });

    it('is a fix when only bugs were fixed', () => {
        expect(verdictOf(['Bug Fix: Fixed a bug where it did nothing.']).verdict).toBe('fix');
    });
});
