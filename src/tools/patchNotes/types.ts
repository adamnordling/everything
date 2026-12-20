/** One release of a product, as listed beside the notes. */
export interface Version {
    id: string;
    label: string;
}

/** What a change did to a champion, item or rune; `mixed` has both buffs and nerfs. */
export type Verdict = 'buff' | 'nerf' | 'mixed' | 'adjust' | 'fix';

/** One champion, item or rune that the patch touched. */
export interface Change {
    name: string;
    /** The id of its entry in the notes, to jump to. */
    anchor: string;
    icon?: string;
    verdict: Verdict;
    /** The line that best shows what happened. */
    hint: string;
}

/** The changes under one heading, such as Champions or Runes. */
export interface Group {
    label: string;
    anchor: string;
    changes: Change[];
}

export interface Skin {
    name: string;
    rp?: string;
    /** A small picture of how it looks. */
    image?: string;
    link: string;
}

export interface Summary {
    /** The parts of the notes, to jump to. */
    jumps: { label: string; anchor: string; count?: number }[];
    /** A label and a sentence each. */
    lines: { label: string; text: string }[];
    groups: Group[];
    skins: Skin[];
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
    body: DocumentFragment;
    link: { label: string; url: string };
}

export interface Product {
    id: string;
    name: string;
    section: 'games' | 'programming';
    /** Banner colour, as a hue. */
    hue: number;
    /** Newest first. */
    versions: () => Promise<Version[]>;
    /** `newest` notes can still change, with hotfixes and corrections, so they are asked for again sooner. */
    notes: (version: Version, newest: boolean) => Promise<Notes>;
}
