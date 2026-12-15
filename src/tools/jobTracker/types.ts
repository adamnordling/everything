import { localDateKey } from '../../core/dates';

export type Status = 'saved' | 'applied' | 'interview' | 'offer' | 'accepted' | 'rejected' | 'declined' | 'noanswer';

/** Today as YYYY-MM-DD in the user's own time zone. */
export const today = (): string => localDateKey();

export const STATUSES: ReadonlyArray<{ id: Status; label: string }> = [
    { id: 'saved', label: 'Saved' },
    { id: 'applied', label: 'Applied' },
    { id: 'interview', label: 'Interview' },
    { id: 'offer', label: 'Offer' },
    { id: 'accepted', label: 'Accepted' },
    { id: 'rejected', label: 'Rejected' },
    { id: 'declined', label: 'I declined' },
    { id: 'noanswer', label: 'No reply' }
];

/** One checkpoint on the way: what happened, and when (YYYY-MM-DD). */
export interface Step {
    status: Status;
    date: string;
}

export interface Job {
    id: string;
    source: 'platsbanken' | 'pasted';
    added: number;
    /** The latest step in `history`. */
    status: Status;
    history: Step[];
    notes: string;
    title: string;
    company: string;
    location: string;
    workplace: string;
    employment: string;
    hours: string;
    deadline: string;
    url: string;
    applyUrl: string;
    pay: string;
    experience: string;
    education: string;
    languages: string[];
    licence: string;
    /** Skills the ad requires, asks for as a plus, or only mentions. */
    must: string[];
    nice: string[];
    mentioned: string[];
    /** Groups of required skills where knowing any one is enough ("Java, C# or Python"). */
    either: string[][];
    requirements: string[];
    merits: string[];
    duties: string[];
    perks: string[];
    about: string;
    companySize: string;
    /** When the ad went up, and how many people have shown interest, as the source words it. */
    posted: string;
    interest: string;
    occupation: string;
    orgNumber: string;
    /** Who the ad says to ask: a first choice by name, and every listed way to reach them. */
    contactName: string;
    contact: string;
    /** The ad as written, so nothing is lost when the reader cannot sort it into sections. */
    text: string;
    companyUrl: string;
}
