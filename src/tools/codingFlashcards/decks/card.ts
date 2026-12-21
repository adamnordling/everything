import type { FlashcardItem } from '../types';

/** A concept card, pictured as the short flow of its idea. */
export const card = (id: string, topic: string, prompt: string, answer: string, flow: string[]): FlashcardItem => ({
    id,
    topic,
    prompt,
    answer,
    visual: { type: 'pipeline', label: topic, steps: flow.map(title => ({ title })) }
});
