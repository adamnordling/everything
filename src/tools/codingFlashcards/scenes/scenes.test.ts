import { describe, expect, it } from 'vitest';
import { FLASHCARD_DECKS } from '../flashcardsData';
import { SCENES } from './index';
import { MESSAGE } from './kit';

describe.each(Object.entries(SCENES))('%s scenes', (deckId, scenes) => {
    const cards = FLASHCARD_DECKS.find(deck => deck.id === deckId)?.cards ?? [];

    it('has one scene per card and no strays', () => {
        expect(Object.keys(scenes).sort()).toEqual(cards.map(card => card.id).sort());
    });

    it.each(Object.entries(scenes))('%s is well formed', (_id, scene) => {
        expect(scene.steps.length).toBeGreaterThan(1);
        for (const step of scene.steps) {
            if (scene.kind === 'cols') expect(step.split(' | ')).toHaveLength(scene.heads.length);
            if (scene.kind !== 'seq') continue;
            const [, from, to = from] = MESSAGE.exec(step) ?? [];
            expect(Number(from)).toBeLessThan(scene.heads.length);
            expect(Number(to)).toBeLessThan(scene.heads.length);
        }
    });
});
