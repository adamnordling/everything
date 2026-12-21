import { describe, expect, it } from 'vitest';
import { CHROMIUM_DECK } from '../decks/chromiumDeck';
import { LINUX_TERMINAL_DECK } from '../decks/linuxTerminalDeck';
import { WINDOWS_DECK } from '../decks/windowsDeck';
import { CHROME_KIT, CHROME_TASKS } from './chrome';
import { parseChords } from './kit';
import { LINUX_KIT, LINUX_TASKS } from './linux';
import { WINDOWS_KIT, WINDOWS_TASKS } from './windows';

describe.each([
    { deck: CHROMIUM_DECK, kit: CHROME_KIT, tasks: CHROME_TASKS },
    { deck: WINDOWS_DECK, kit: WINDOWS_KIT, tasks: WINDOWS_TASKS },
    { deck: LINUX_TERMINAL_DECK, kit: LINUX_KIT, tasks: LINUX_TASKS }
])('every card can be solved', ({ deck, kit, tasks }) => {
    it.each(deck.cards.map(card => card.id))('%s', id => {
        const solution = (tasks as Record<string, { solution: string }>)[id]?.solution;
        if (!solution) throw new Error(`No practice task for ${id}`);
        const session = kit.start(id);
        expect(session.solved()).toBe(false);

        let solved = false;
        for (const key of parseChords(solution)) {
            session.press(key);
            solved ||= session.solved();
        }
        expect(solved).toBe(true);
    });
});
