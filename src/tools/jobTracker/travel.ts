// Whether a job keeps you in one office or has you driving and travelling, read from the ad's own words.
import type { Job } from './types';

export interface Travel {
    level: 'much' | 'some' | 'none';
    /** Full wording for the details, and a short one for lists. */
    label: string;
    short: string;
    why: string[];
}

/** [what to look for, weight, how to say it]. Each is counted once, however often it appears. */
const SIGNALS: Array<[RegExp, number, string]> = [
    [/tjänstebil|company car|firmabil/i, 2, 'Company car'],
    [/egen bil|own car|tillgång till bil|access to (?:a )?car|disponera bil/i, 2, 'Own car needed'],
    [
        /\b(?:truck|delivery|bus|taxi) driver\b|chaufför|lastbil|budbil|distributionsbil|hemtjänst/i,
        3,
        'Driving is the job'
    ],
    [
        /resor i tjänsten|tjänsteresor|resande|reser (?:mycket|ofta)|ofta på resa|(?:frequent|extensive|regular|business) travel|travel(?:ling)? (?:is )?(?:required|frequently|often)|travel up to/i,
        2,
        'Travel'
    ],
    [
        /kundbesök|besöka kunder|hos kund|ute hos|hembesök|visit(?:ing)? (?:our )?(?:customers|clients)|client sites?|customer sites?|on-?site at (?:the )?(?:client|customer)|fältservice|field service|installatör|montör|servicetekniker|ronderande/i,
        2,
        'Visits customers or sites'
    ],
    [
        /uppdrag hos|assignments? (?:at|with) (?:the )?(?:client|customer)|placed at (?:the )?(?:client|customer)/i,
        1,
        'Assignments at customers'
    ]
];

/** The ad's words for working in one place, or from home. */
const DESK =
    /på kontoret|vårt kontor|våra kontor|kontorsarbete|kontorsmiljö|kontorstjänst|office-based|(?:at|in) (?:our|the) office|distansarbete|hybrid|remote|hemarbete|work from home/i;

/** Titles that are desk work unless the ad says otherwise. */
const DESK_TITLE =
    /utvecklare|programmerare|systemingenjör|mjukvaru|developer|software|data (?:engineer|scientist|analyst)|analytiker|administratör|ekonom|designer/i;

/** Reading an ad is slow and a list asks again each time it is drawn. An edited job is read anew. */
const readAds = new WeakMap<Job, { words: string; travel: Travel }>();

export function travelOf(job: Job): Travel {
    const duties = [...job.duties, ...job.requirements].join('\n');
    const all = [job.text, duties, job.merits.join('\n'), job.licence, job.title, job.employment].join('\n');
    const words = `${all}\n${job.workplace}`;
    const known = readAds.get(job);
    if (known?.words === words) return known.travel;
    const travel = readAd(job, duties, all);
    readAds.set(job, { words, travel });
    return travel;
}

function readAd(job: Job, duties: string, all: string): Travel {
    const why: string[] = [];
    let score = 0;
    const add = (weight: number, reason: string): void => {
        score += weight;
        why.push(reason);
    };

    for (const [pattern, weight, reason] of SIGNALS) if (pattern.test(all)) add(weight, reason);
    // A consultancy's own "about us" does not count: only a consulting job does
    // Phrases about this job, not a consultancy describing itself
    const hired =
        /konsultuppdrag|konsultanställ|som konsult\b|uppdrag hos (?:vår|våra|en) kund|consultant assignment|as a consultant/i;
    if (/konsult|consultant/i.test(`${job.title}\n${job.employment}`) || hired.test(job.text))
        add(2, 'Consulting role');
    else if (/konsult|consultant/i.test(duties)) add(1, 'Consulting work');
    if (/körkort|driving licen[cs]e|driver'?s licen[cs]e/i.test(all) || job.licence)
        add(job.licence ? 2 : 1, 'Driving licence asked for');

    const share =
        /(?:resor|resande|travel(?:ling)?)[^.\n]{0,40}?(\d{1,3})\s?%|(\d{1,3})\s?%[^.\n]{0,25}?(?:resor|resande|travel)/i.exec(
            all
        );
    const percent = Number(share?.[1] ?? share?.[2] ?? 0);
    if (percent) add(percent >= 25 ? 3 : 1, `Travel about ${String(percent)}%`);

    if (score >= 4) return { level: 'much', label: 'Lots of driving or travel', short: 'Lots of driving', why };
    if (score >= 2) return { level: 'some', label: 'Some driving or travel', short: 'Some driving', why };
    const said = DESK.test(all) || Boolean(job.workplace);
    if (said || (!why.length && DESK_TITLE.test(job.title))) {
        why.push(said ? 'The ad describes office, hybrid or remote work' : 'Going by the title; the ad does not say');
        const label = said ? 'Office job' : 'Likely an office job';
        return { level: 'none', label, short: said ? 'Office' : 'Likely office', why };
    }
    return { level: 'none', label: 'No driving or travel mentioned', short: '', why };
}
