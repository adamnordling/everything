export type Status = 'saved' | 'applied' | 'interview' | 'offer' | 'rejected';

export const STATUSES: ReadonlyArray<{ id: Status; label: string }> = [
    { id: 'saved', label: 'Interested' },
    { id: 'applied', label: 'Applied' },
    { id: 'interview', label: 'Interview' },
    { id: 'offer', label: 'Offer' },
    { id: 'rejected', label: 'Not for me' }
];

export interface Job {
    id: string;
    source: 'platsbanken' | 'pasted';
    added: number;
    status: Status;
    /** Your own score, 0 (unrated) to 5. */
    fit: number;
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
    companyUrl: string;
}
