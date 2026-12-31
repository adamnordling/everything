// Platsbanken's open job-ad API (JobTech): no key, and it answers browsers. Ads are removed once they close.
import { remember } from '../../core/remember';
import { openCache, savedAt, stamped } from '../../core/timedCache';
import { extractAd } from './extract';
import { findSkills } from './skills';
import { type Job, today } from './types';

const BASE = 'https://jobsearch.api.jobtechdev.se';
export const MAX_TEXT = 8000;

type Rec = Record<string, unknown>;

const obj = (value: unknown): Rec => (typeof value === 'object' && value !== null ? (value as Rec) : {});
const str = (value: unknown): string => (typeof value === 'string' ? value : '');
const label = (value: unknown): string => str(obj(value)['label']);
const labels = (value: unknown): string[] => (Array.isArray(value) ? value.map(label).filter(Boolean) : []);
const unique = (items: string[]): string[] => [...new Set(items)];

/** Adding one title or place repeats all the other searches, so their answers are used again for five minutes. */
const getJson = remember(5 * 60_000, async (path): Promise<unknown> => {
    const res = await fetch(`${BASE}${path}`, {
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(15000)
    });
    if (res.status === 404) throw new Error('That ad is no longer on Platsbanken. Ads are removed when they close.');
    if (!res.ok) throw new Error(`Platsbanken did not answer (${String(res.status)}).`);
    return res.json();
});

/** The ad number from a Platsbanken link, or a bare number. */
export function adId(input: string): string | null {
    const text = input.trim();
    return /^\d{6,10}$/.exec(text)?.[0] ?? /annonser\/(\d{6,10})/.exec(text)?.[1] ?? null;
}

export const PAGE = 25;

/**
 * One page of ads for several searches at once ("software developer Växjö", "cloud engineer Växjö"), newest first.
 * The search has no "or", and it reads place names out of the text, so each title and place pair is its own search.
 */
export async function browse(
    queries: string[][],
    page: number,
    /** Gets the jobs of each search as soon as it answers. */
    onPart: (jobs: Job[]) => void
): Promise<{ total: number; jobs: Job[]; more: boolean; missed: number }> {
    const ask = async (query: string): Promise<Rec> => {
        const [, filter = '', q = query] = /^#(\S+)\s*(.*)$/.exec(query) ?? [];
        const params = `limit=${String(PAGE)}&offset=${String(page * PAGE)}&q=${encodeURIComponent(q)}`;
        return obj(await getJson(`/search?${params}${filter ? `&${filter}` : ''}`));
    };
    const jobsIn = (data: Rec): Job[] => (Array.isArray(data['hits']) ? data['hits'] : []).map(hit => adOnce(obj(hit)));
    // Each search lists looser wordings to fall back to, used only while the stricter one finds nothing
    const settled = await Promise.allSettled(
        queries.map(async alternatives => {
            let data: Rec = {};
            for (const q of alternatives) {
                data = await ask(q);
                if (Number(obj(data['total'])['value']) > 0) break;
            }
            onPart(jobsIn(data));
            return data;
        })
    );
    // One failed search must not hide what the others found
    const answers = settled.flatMap(s => (s.status === 'fulfilled' ? [s.value] : []));
    const failure = settled.find(s => s.status === 'rejected');
    if (failure && !answers.length) {
        throw failure.reason instanceof Error ? failure.reason : new Error('Platsbanken did not answer.');
    }
    const byId = new Map<string, Job>();
    let total = 0;
    let more = false;
    for (const data of answers) {
        const found = Number(obj(data['total'])['value']) || 0;
        total += found;
        more ||= found > (page + 1) * PAGE;
        for (const job of jobsIn(data)) byId.set(job.id, job);
    }
    return { total, jobs: [...byId.values()], more, missed: settled.length - answers.length };
}

/** Ads by their answer, since several searches and every redraw meet the same ones. */
const readAds = new WeakMap<Rec, Job>();

function adOnce(ad: Rec): Job {
    const known = readAds.get(ad);
    if (known) return known;
    const job = fromAd(ad);
    readAds.set(ad, job);
    return job;
}

const FEED_STORE = 'everything-job-feed-v1';
const FEED_URL = '/job-tracker/feed';
const FEED_MS = 3 * 86_400_000;
/** Enough to fill the list; the whole of a wide search would be several megabytes. */
const FEED_KEPT = 60;

/** The jobs the same search found on an earlier visit, to show while it is made again. */
export async function savedFeed(search: string): Promise<unknown[]> {
    const answer = await (await openCache(FEED_STORE))?.match(FEED_URL);
    if (!answer || Date.now() - savedAt(answer) > FEED_MS) return [];
    const feed = obj(await answer.json().catch(() => null));
    return feed['search'] === search && Array.isArray(feed['jobs']) ? (feed['jobs'] as unknown[]) : [];
}

export async function saveFeed(search: string, jobs: Job[]): Promise<void> {
    const body = JSON.stringify({ search, jobs: jobs.slice(0, FEED_KEPT) });
    // Without room the next visit just starts empty
    await (await openCache(FEED_STORE))?.put(FEED_URL, stamped(body)).catch(() => undefined);
}

/** The ad's contacts, with union representatives left out of the one you would write to. */
function contactsOf(ad: Rec): { contactName: string; contact: string } {
    const all = (Array.isArray(ad['application_contacts']) ? ad['application_contacts'] : []).map(obj);
    const line = (c: Rec): string =>
        [str(c['name']), str(c['description']), str(c['email']), str(c['telephone'])].filter(Boolean).join(', ');
    const union = /fack|union|akademikerna|unionen|saco|vision|sveriges ingenjörer|ledarna/i;
    const person = all.find(c => str(c['name']).includes(' ') && !union.test(`${line(c)} ${str(c['contact_type'])}`));
    return { contactName: str(person?.['name']), contact: all.map(line).filter(Boolean).join(' · ') };
}

/** An ad's skill labels, written the way this tool names them. */
const canon = (names: string[]): string[] => names.map(n => findSkills(n)[0] ?? n);

function fromAd(ad: Rec): Job {
    const text = str(obj(ad['description'])['text']);
    const read = extractAd(text);
    const employer = obj(ad['employer']);
    const listed = contactsOf(ad);
    const address = obj(ad['workplace_address']);
    const id = str(ad['id']);

    const must = unique([...canon(labels(obj(ad['must_have'])['skills'])), ...read.must]);
    const nice = unique([...canon(labels(obj(ad['nice_to_have'])['skills'])), ...read.nice]).filter(
        s => !must.includes(s)
    );
    const mentioned = read.mentioned.filter(s => !must.includes(s) && !nice.includes(s));

    const scope = obj(ad['scope_of_work']);
    const hours = [
        label(ad['working_hours_type']),
        typeof scope['min'] === 'number' && scope['min'] !== 100
            ? `${String(scope['min'])}–${String(scope['max'])}%`
            : ''
    ]
        .filter(Boolean)
        .join(' ');
    const licence = labels(ad['driving_license']);
    const pay =
        str(ad['salary_description']) ||
        read.pay ||
        (label(ad['salary_type']) ? `${label(ad['salary_type'])} (amount not stated)` : '');
    const place = str(address['city']) || str(address['municipality']);

    return {
        id: `pb-${id}`,
        source: 'platsbanken',
        added: Date.now(),
        status: 'saved',
        history: [{ status: 'saved', date: today() }],
        notes: '',
        title: str(ad['headline']) || read.title,
        company: str(employer['name']),
        location:
            [place, str(address['region'])].filter((p, i, all) => p && all.indexOf(p) === i).join(', ') ||
            read.location,
        workplace: label(ad['workplace_model']) || read.workplace,
        employment:
            [label(ad['employment_type']), label(ad['duration'])].filter(Boolean).join(' · ') || read.employment,
        hours: hours || read.hours,
        deadline: str(ad['application_deadline']).slice(0, 10) || read.deadline,
        url: str(ad['webpage_url']) || `https://arbetsformedlingen.se/platsbanken/annonser/${id}`,
        applyUrl: str(obj(ad['application_details'])['url']),
        pay,
        experience: read.experience || (ad['experience_required'] === true ? 'Experience required' : ''),
        education:
            unique([
                ...labels(obj(ad['must_have'])['education_level']),
                ...labels(obj(ad['must_have'])['education'])
            ]).join(', ') || read.education,
        languages: unique([...labels(obj(ad['must_have'])['languages']), ...read.languages]),
        licence: [
            licence.length
                ? `Driving licence ${licence.join(', ')}`
                : ad['driving_license_required'] === true
                  ? 'Driving licence'
                  : read.licence,
            ad['access_to_own_car'] === true ? 'Own car' : ''
        ]
            .filter(Boolean)
            .join(', '),
        must,
        nice,
        mentioned,
        either: read.either.filter(g => g.every(s => must.includes(s))),
        requirements: read.requirements,
        merits: read.merits,
        duties: read.duties,
        perks: read.perks,
        about: read.about || str(obj(ad['description'])['company_information']),
        companySize: read.companySize,
        posted: str(ad['publication_date']).slice(0, 10),
        interest: '',
        occupation: label(ad['occupation']),
        orgNumber: str(employer['organization_number']),
        contactName: listed.contactName || read.contactName,
        contact: listed.contact || read.contact,
        text: text.slice(0, MAX_TEXT),
        companyUrl: str(employer['url']) || read.companyUrl
    };
}

export async function fetchAd(id: string): Promise<Job> {
    return fromAd(obj(await getJson(`/ad/${id}`)));
}
