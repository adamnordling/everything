// Platsbanken's open job-ad API (JobTech): no key, and it answers browsers. Ads are removed once they close.
import { extractAd } from './extract';
import { findSkills } from './skills';
import type { Job } from './types';

const BASE = 'https://jobsearch.api.jobtechdev.se';

type Rec = Record<string, unknown>;

const obj = (value: unknown): Rec => (typeof value === 'object' && value !== null ? (value as Rec) : {});
const str = (value: unknown): string => (typeof value === 'string' ? value : '');
const label = (value: unknown): string => str(obj(value)['label']);
const labels = (value: unknown): string[] => (Array.isArray(value) ? value.map(label).filter(Boolean) : []);
const unique = (items: string[]): string[] => [...new Set(items)];

async function getJson(path: string): Promise<unknown> {
    const res = await fetch(`${BASE}${path}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
    if (res.status === 404) throw new Error('That ad is no longer on Platsbanken. Ads are removed when they close.');
    if (!res.ok) throw new Error(`Platsbanken did not answer (${String(res.status)}).`);
    return res.json();
}

/** The ad number from a Platsbanken link, or a bare number. */
export function adId(input: string): string | null {
    const text = input.trim();
    return /^\d{6,10}$/.exec(text)?.[0] ?? /annonser\/(\d{6,10})/.exec(text)?.[1] ?? null;
}

export interface AdHit {
    id: string;
    title: string;
    company: string;
    city: string;
    deadline: string;
}

export async function searchAds(query: string): Promise<{ total: number; hits: AdHit[] }> {
    const data = obj(await getJson(`/search?limit=15&q=${encodeURIComponent(query)}`));
    const hits = (Array.isArray(data['hits']) ? data['hits'] : []).map(h => {
        const ad = obj(h);
        return {
            id: str(ad['id']),
            title: str(ad['headline']),
            company: str(obj(ad['employer'])['name']),
            city: str(obj(ad['workplace_address'])['municipality']),
            deadline: str(ad['application_deadline']).slice(0, 10)
        };
    });
    return { total: Number(obj(data['total'])['value']) || hits.length, hits };
}

/** An ad's skill labels, written the way this tool names them. */
const canon = (names: string[]): string[] => names.map(n => findSkills(n)[0] ?? n);

function fromAd(ad: Rec): Job {
    const text = str(obj(ad['description'])['text']);
    const read = extractAd(text);
    const employer = obj(ad['employer']);
    const address = obj(ad['workplace_address']);
    const id = str(ad['id']);

    const must = unique([...canon(labels(obj(ad['must_have'])['skills'])), ...read.must]);
    const nice = unique([...canon(labels(obj(ad['nice_to_have'])['skills'])), ...read.nice]).filter(s => !must.includes(s));
    const mentioned = read.mentioned.filter(s => !must.includes(s) && !nice.includes(s));

    const scope = obj(ad['scope_of_work']);
    const hours = [label(ad['working_hours_type']), scope['min'] !== undefined && scope['min'] !== 100 ? `${String(scope['min'])}–${String(scope['max'])}%` : '']
        .filter(Boolean)
        .join(' ');
    const licence = labels(ad['driving_license']);
    const pay = str(ad['salary_description']) || read.pay || (label(ad['salary_type']) ? `${label(ad['salary_type'])} (amount not stated)` : '');
    const place = str(address['city']) || str(address['municipality']);

    return {
        id: `pb-${id}`,
        source: 'platsbanken',
        added: Date.now(),
        status: 'saved',
        fit: 0,
        notes: '',
        title: str(ad['headline']) || read.title,
        company: str(employer['name']),
        location: [place, str(address['region'])].filter((p, i, all) => p && all.indexOf(p) === i).join(', ') || read.location,
        workplace: label(ad['workplace_model']) || read.workplace,
        employment: [label(ad['employment_type']), label(ad['duration'])].filter(Boolean).join(' · ') || read.employment,
        hours: hours || read.hours,
        deadline: str(ad['application_deadline']).slice(0, 10) || read.deadline,
        url: str(ad['webpage_url']) || `https://arbetsformedlingen.se/platsbanken/annonser/${id}`,
        applyUrl: str(obj(ad['application_details'])['url']),
        pay,
        experience: read.experience || (ad['experience_required'] === true ? 'Experience required' : ''),
        education: unique([...labels(obj(ad['must_have'])['education_level']), ...labels(obj(ad['must_have'])['education'])]).join(', ') || read.education,
        languages: unique([...labels(obj(ad['must_have'])['languages']), ...read.languages]),
        licence: licence.length ? `Driving licence ${licence.join(', ')}` : ad['driving_license_required'] === true ? 'Driving licence' : read.licence,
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
        companyUrl: str(employer['url']) || read.companyUrl
    };
}

export async function fetchAd(id: string): Promise<Job> {
    return fromAd(obj(await getJson(`/ad/${id}`)));
}
