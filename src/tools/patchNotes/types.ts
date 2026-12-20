/** One release of a product, as listed beside the notes. */
export interface Version {
    id: string;
    label: string;
}

/** What a change did to a champion, item, rune or augment; `mixed` has both buffs and nerfs. */
export type Verdict = 'buff' | 'nerf' | 'mixed' | 'adjust' | 'fix' | 'added' | 'removed';

/** One champion, item, rune or augment that the patch touched. */
export interface Change {
    name: string;
    icon?: string;
    verdict: Verdict;
    /** Everything written about it, with its pictures, shown on hover. */
    detail?: DocumentFragment;
}

/** A change that is not about one named thing, such as "Nexus health reduced to 3000 from 5500". */
export interface Note {
    /** Plain text, for judging it. */
    text: string;
    /** What it says, with its pictures and bold text. */
    line: DocumentFragment;
    verdict: Verdict;
    /** The lines under it, shown on hover. */
    detail?: DocumentFragment;
}

/** The changes under one heading, such as Champions or Runes. */
export interface Group {
    label: string;
    changes: Change[];
    notes: Note[];
}

export interface Skin {
    name: string;
    /** The price in RP. */
    rp?: string;
    /** How else it is earned, such as "Battle Pass". */
    note?: string;
    /** A picture of how it looks. */
    image?: string;
    /** The chromas that came out with it. */
    chromas: Chroma[];
}

export interface Chroma {
    name: string;
    /** A CSS colour, worked out from the name. */
    color: string;
}

/** New chromas for a skin that came out earlier. */
export interface ChromaSet {
    name: string;
    image?: string;
    chromas: Chroma[];
}

/** Small things added in bulk, such as emotes, summoner icons and ward skins. */
export interface Collection {
    label: string;
    items: { name: string; image?: string }[];
}

export interface Summary {
    /** The parts of the notes, to jump to. */
    jumps: { label: string; anchor: string; count?: number }[];
    /** A label and a sentence each. */
    lines: { label: string; text: string }[];
    groups: Group[];
    skins: Skin[];
    chromas: ChromaSet[];
    collections: Collection[];
}

export interface Notes {
    title: string;
    /** As the source writes it. */
    date?: string;
    /** A few short lines for the banner. */
    headlines: string[];
    /** A picture for the banner, always from an allowed host. */
    image?: string;
    summary: Summary;
    /** The full text, for products whose summary does not hold all of it. */
    body?: DocumentFragment;
    link: { label: string; url: string };
}

export interface Product {
    id: string;
    name: string;
    section: 'games' | 'programming';
    /** Banner colour, as a hue. */
    hue: number;
    /** Why the notes cannot be read yet; the product is listed with this text instead of versions. */
    pending?: string;
    /** Newest first. */
    versions: () => Promise<Version[]>;
    /** `newest` notes can still change, with hotfixes and corrections, so they are asked for again sooner. */
    notes: (version: Version, newest: boolean) => Promise<Notes>;
}
