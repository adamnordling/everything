import { describe, expect, it } from 'vitest';
import { syncDecks } from './dailyProgress';
import { DECK_PATH } from './deckPath';
import { FLASHCARD_DECKS } from './flashcardsData';
import type { FlashcardProgressState } from './types';

const deck = FLASHCARD_DECKS.slice(0, 1);
const ids = deck.flatMap(d => d.cards.map(card => card.id));
const id = deck[0]?.id ?? '';
const state = (): FlashcardProgressState => ({ activeDeckId: id, doneIds: [...ids], completedOn: {} });

describe('daily deck completion', () => {
    it('stays finished the same day and starts over the next', () => {
        const progress = state();
        expect(syncDecks(progress, deck, '2026-01-01').finished).toEqual([id]);
        expect(syncDecks(progress, deck, '2026-01-01').finished).toEqual([]);
        expect(progress.doneIds).toHaveLength(ids.length);
        syncDecks(progress, deck, '2026-01-02');
        expect(progress.doneIds).toEqual([]);
        expect(progress.completedOn).toEqual({});
    });

    it('lists every deck in the path once', () => {
        expect(DECK_PATH.map(step => step.id).sort()).toEqual(FLASHCARD_DECKS.map(d => d.id).sort());
    });
});
