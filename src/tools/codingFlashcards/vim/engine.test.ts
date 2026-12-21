import { describe, expect, it } from 'vitest';
import { VIM_DECK } from '../decks/vimDeck';
import { Vim, parseKeys } from './engine';
import { SCENARIOS, isSolved } from './scenarios';

describe('every Vim card can be solved', () => {
    it.each(VIM_DECK.cards.map(card => card.id))('%s', id => {
        const scenario = SCENARIOS[id];
        if (!scenario) throw new Error(`No practice task for ${id}`);
        const vim = new Vim(scenario.buffers);
        expect(isSolved(vim, scenario)).toBe(false);

        let solved = false;
        for (const key of parseKeys(scenario.solution)) {
            vim.press(key);
            solved ||= isSolved(vim, scenario);
        }
        expect(solved, vim.text).toBe(true);
    });
});
