import type { Product } from './types';

/** A game that is listed but cannot be read yet, with the reason shown in place of notes. */
const soon = (id: string, name: string, hue: number, pending: string): Product => ({
    id,
    name,
    section: 'games',
    hue,
    pending,
    versions: () => Promise.resolve([]),
    notes: () => Promise.reject(new Error('Not available yet'))
});

export const teamfightTactics = soon(
    'tft',
    'Teamfight Tactics',
    285,
    "Riot's TFT patch notes only exist on teamfighttactics.leagueoflegends.com, which does not allow other websites to read it. It needs a small server step that fetches the page for this site. Everything else is ready, because the notes are laid out like League's."
);

export const blackDesert = soon(
    'bdo',
    'Black Desert',
    30,
    "Black Desert's patch notes live on the official site, which blocks automated reading, and Steam's news feed does not allow other websites to read it. It needs a small server step, and Steam only carries event announcements, not the full class changes."
);
