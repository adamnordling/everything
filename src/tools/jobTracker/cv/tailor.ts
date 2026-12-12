/**
 * Drafts a letter for a saved job from two things only: what the ad says and what the CV says. Nothing is claimed
 * that the CV does not back up, and what only the writer can know is left in [brackets].
 */
import { findSkills, isSoft } from '../skills';
import type { Job } from '../types';
import type { CvContent, CvData, CvLang, Entry, TextField } from './cvDocument';

export const LETTER_KEYS = ['company', 'role', 'recipient', 'greeting', 'body', 'closing'] as const satisfies readonly TextField[];

export type Letter = Record<(typeof LETTER_KEYS)[number], string>;

export interface SkillMatch {
    have: string[];
    lack: string[];
}

export function matchSkills(job: Job, cv: CvContent): SkillMatch {
    const f = cv.fields;
    const entries = [...cv.experience, ...cv.education, ...cv.projects];
    // Headline and profile are left out: they often name what you want to learn, which the letter must not claim
    const own = [f.skills, ...entries.map(e => `${e.title} ${e.org} ${e.text}`)].join('\n');
    const mine = new Set(findSkills(own).map(s => s.toLowerCase()));
    const asked = [...new Set([...job.must, ...job.nice, ...job.mentioned])].filter(s => !isSoft(s));
    return {
        have: asked.filter(s => mine.has(s.toLowerCase())),
        lack: asked.filter(s => !mine.has(s.toLowerCase()))
    };
}

const list = (items: string[], and: string): string =>
    items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1] ?? ''}`;

/** For use inside a sentence; abbreviations such as UX keep their capitals. */
const lower = (value: string): string =>
    /^\p{Lu}\p{Ll}/u.test(value) ? value.charAt(0).toLowerCase() + value.slice(1) : value;

/** Turns a CV bullet, which starts with a past-tense verb, into a sentence about yourself. Null if it does not. */
function sentence(bullet: string, lead: string, lang: CvLang): string | null {
    const clean = bullet.replace(/^\s*[-–•*]\s*/, '').replace(/\.$/, '').trim();
    const [verb = '', ...rest] = clean.split(' ');
    const past =
        lang === 'sv'
            ? /^(\p{L}+(de|te)|skrev|höll|tog|gav|drog|fick|drev)$/iu
            : /^(\p{L}+ed|built|wrote|led|set|ran|made|cut|won|took|drove|grew|taught)$/iu;
    if (!past.test(verb)) return null;
    // Swedish puts the verb before the subject after an opening phrase
    return lang === 'sv'
        ? `${lead} ${lower(verb)} jag ${rest.join(' ')}.`
        : `${lead}${lead ? ' ' : ''}I ${lower(verb)} ${rest.join(' ')}.`;
}

/** The jobs and projects that show the most of what the ad asks for, work before projects on a tie. */
function examples(cv: CvContent, have: string[], lang: CvLang): string[] {
    const score = (e: Entry): number => {
        const found = new Set(findSkills(`${e.title} ${e.org} ${e.text}`));
        return have.filter(s => found.has(s)).length * 2 + (/\d/.test(e.text) ? 1 : 0);
    };
    const all = [
        ...cv.experience.map(e => ({ e, work: true })),
        ...cv.projects.map(e => ({ e, work: false }))
    ]
        .filter(x => x.e.text.trim())
        .sort((a, b) => score(b.e) - score(a.e) || Number(b.work) - Number(a.work))
        .slice(0, 2);

    return all.map(({ e, work }) => {
        const where = work
            ? lang === 'sv'
                ? `Som ${lower(e.title)} hos ${e.org}`
                : `As ${lower(e.title)} at ${e.org},`
            : lang === 'sv'
              ? `I projektet ${e.title}`
              : `In the project ${e.title},`;
        const [first = '', second] = e.text.split('\n').filter(l => l.trim());
        const opening = sentence(first, where, lang) ?? `${where.replace(/,$/, '')}: ${first}`;
        const more = second ? sentence(second, lang === 'sv' ? 'Dessutom' : '', lang) : null;
        return more ? `${opening} ${more}` : opening;
    });
}

export function tailorLetter(job: Job, cv: CvContent, lang: CvLang): Letter {
    const sv = lang === 'sv';
    const { have } = matchSkills(job, cv);
    const skills = list(have.slice(0, 5), sv ? 'och' : 'and');
    const role = job.title.trim();
    const company = job.company.trim() || (sv ? '[företaget]' : '[the company]');
    const duty = job.duties[0]?.replace(/\.$/, '').trim();

    const opening = sv
        ? `Jag söker tjänsten som ${role} hos ${company}.${skills ? ` I annonsen lyfter ni fram ${skills}, som jag har arbetat med.` : ''}`
        : `I am applying for the ${role} position at ${company}.${skills ? ` Your ad asks for ${skills}, which I have worked with.` : ''}`;
    const why = sv
        ? `${duty ? `Särskilt lockar det ni beskriver så här: ”${duty}”. ` : ''}[Skriv en mening om varför just ${company}: deras produkt, uppdrag eller arbetssätt.]`
        : `${duty ? `I was drawn to this part of the role: “${duty}”. ` : ''}[Write one sentence on why ${company}: their product, mission or way of working.]`;
    const next = sv
        ? 'Jag berättar gärna mer i ett samtal om hur jag kan bidra i ert team.'
        : 'I would welcome the chance to talk about how I can contribute to your team.';

    return {
        company: job.company.trim(),
        role,
        recipient: '',
        greeting: '',
        body: [opening, ...examples(cv, have, lang), why, next].join('\n\n'),
        closing: ''
    };
}

export interface TailoredCv {
    data: CvData;
    /** What moved, in words the editor can show. */
    changes: string[];
}

/** Stable: things that match equally keep the order you gave them. */
const byScore = <T>(items: T[], score: (item: T) => number): T[] => [...items].sort((a, b) => score(b) - score(a));

/**
 * The CV as it is shown for one job. Nothing is added, removed or renamed, only reordered, and what you typed is
 * left alone. Work experience stays newest first, which recruiters expect.
 */
export function tailorCv(job: Job, data: CvData): TailoredCv {
    const asked = new Set([...job.must, ...job.nice, ...job.mentioned].filter(s => !isSoft(s)).map(s => s.toLowerCase()));
    const score = (value: string): number => findSkills(value).filter(s => asked.has(s.toLowerCase())).length;
    const changes: string[] = [];

    const bullets = (e: Entry): Entry => ({ ...e, text: byScore(e.text.split('\n'), score).join('\n') });
    const experience = data.experience.map(bullets);
    const projects = byScore(data.projects.map(bullets), e => score(`${e.title} ${e.org} ${e.text}`));
    if (projects[0] && projects[0].title !== data.projects[0]?.title) changes.push(`“${projects[0].title}” is first among projects`);

    const lines = data.fields.skills.split('\n').map(line => {
        const at = line.indexOf(':') + 1;
        // Commas inside brackets belong to the skill
        const items = line.slice(at).split(/,(?![^()]*\))/).map(v => v.trim()).filter(Boolean);
        return `${line.slice(0, at)}${at ? ' ' : ''}${byScore(items, score).join(', ')}`;
    });
    const skills = byScore(lines, score).join('\n');
    const bare = (value: string): string => value.replace(/\s+/g, '');
    if (bare(skills) !== bare(data.fields.skills)) changes.push('skills the ad asks for come first');

    return { data: { ...data, fields: { ...data.fields, skills }, experience, projects }, changes };
}
