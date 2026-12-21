/** A finished deck stays finished for the rest of the day, then starts over. */
import type { FlashcardDeck, FlashcardProgressState } from './types';

/** A copy of the stamps without one deck. */
export const without = (stamps: Record<string, string>, deckId: string): Record<string, string> =>
    Object.fromEntries(Object.entries(stamps).filter(([id]) => id !== deckId));

/** YYYY-MM-DD in local time. */
export const today = (): string => new Date().toLocaleDateString('sv-SE');

/**
 * Stamps decks finished today and empties those finished on an earlier day.
 * Returns the decks that were not stamped before, and whether anything changed.
 */
export function syncDecks(
    state: FlashcardProgressState,
    decks: FlashcardDeck[],
    date: string
): { finished: string[]; changed: boolean } {
    const finished: string[] = [];
    let changed = false;
    for (const deck of decks) {
        const stamp = state.completedOn[deck.id];
        const done = new Set(state.doneIds);
        const complete = deck.cards.length > 0 && deck.cards.every(card => done.has(card.id));
        if (stamp !== undefined && stamp !== date) {
            const ids = new Set(deck.cards.map(card => card.id));
            state.doneIds = state.doneIds.filter(id => !ids.has(id));
        } else if (complete && stamp === undefined) {
            state.completedOn[deck.id] = date;
            finished.push(deck.id);
            changed = true;
            continue;
        } else if (complete || stamp === undefined) continue;
        state.completedOn = without(state.completedOn, deck.id);
        changed = true;
    }
    return { finished, changed };
}
