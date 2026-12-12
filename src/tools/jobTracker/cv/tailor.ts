/**
 * Drafts a letter for a saved job from three things only: the ad, the CV and the writer's own answers. Nothing is
 * claimed that the CV does not back up, and what only the writer can know is asked for, never made up.
 */
import { findSkills, isSoft } from '../skills';
import type { Job } from '../types';
import { notesFor, type BankKind, type Note } from './bank';
import type { CvData, CvLang, Entry, TextField } from './cvDocument';

export const LETTER_KEYS = [
    'company',
    'role',
    'recipient',
    'greeting',
    'body',
    'closing'
] as const satisfies readonly TextField[];

export type Letter = Record<(typeof LETTER_KEYS)[number], string>;

/** What only the writer knows. `draft` is the last letter built, to tell it apart from an edited one. */
export const ANSWER_KEYS = ['why', 'role', 'extra', 'draft', 'title'] as const;

export type Answers = Record<(typeof ANSWER_KEYS)[number], string>;

export interface Question {
    key: 'why' | 'role' | 'extra';
    label: string;
    /** The words the letter puts before your answer, so you only write your part. */
    stem: string;
    placeholder: string;
    /** Lines from the ad worth answering. */
    tips: string[];
}

export interface SkillMatch {
    have: string[];
    /** In your CV and the ad, but switched off for this job. */
    off: string[];
    /** In the skills list, but in no job, project or course. */
    unshown: string[];
    lack: string[];
}

/** Every language's notes count towards what you know; only the letter's language is quoted. */
const allNotes = (cv: CvData): Note[] => [...notesFor(cv.bank, 'sv'), ...notesFor(cv.bank, 'en')];

export function matchSkills(job: Job, cv: CvData): SkillMatch {
    const f = cv.fields;
    const entries = [...cv.experience, ...cv.education, ...cv.projects, ...allNotes(cv).map(n => n.e)];
    // Headline and profile are left out: they often name what you want to learn, which the letter must not claim
    const own = [f.skills, ...entries.map(e => `${e.title} ${e.org} ${e.text}`)].join('\n');
    const mine = new Set(findSkills(own).map(s => s.toLowerCase()));
    const asked = [...new Set([...job.must, ...job.nice, ...job.mentioned])].filter(s => !isSoft(s));
    const skipped = new Set(cv.skipped[job.id]);
    const found = asked.filter(s => mine.has(s.toLowerCase()));
    const have = found.filter(s => !skipped.has(s));
    const shown = new Set(
        findSkills(entries.map(e => `${e.title} ${e.org} ${e.text}`).join('\n')).map(s => s.toLowerCase())
    );
    return {
        have,
        off: found.filter(s => skipped.has(s)),
        unshown: have.filter(s => !shown.has(s.toLowerCase())),
        lack: asked.filter(s => !mine.has(s.toLowerCase()))
    };
}

const list = (items: string[], and: string): string =>
    items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1] ?? ''}`;

/** For use inside a sentence; abbreviations such as UX keep their capitals. */
const lower = (value: string): string =>
    /^\p{Lu}\p{Ll}/u.test(value) ? value.charAt(0).toLowerCase() + value.slice(1) : value;

const capital = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

/** Splits a CV bullet into its opening verb and the rest. Null if it does not start with one. */
function action(bullet: string, lang: CvLang): { verb: string; rest: string; har: string } | null {
    const [verb = '', ...rest] = bullet.split(' ');
    // "Skapat", "Byggt": Swedish notes often leave out the "har" in front
    const supine = lang === 'sv' && /^(?!resultat$)(\p{L}+(at|it)|byggt|gjort|lagt|satt)$/iu.test(verb);
    const past =
        lang === 'sv'
            ? /^(\p{L}+(de|te)|skrev|höll|tog|gav|drog|fick|drev)$/iu
            : /^(co-)?(\p{L}+ed|built|wrote|led|set|ran|made|cut|won|took|drove|grew|taught)$/iu;
    return supine || past.test(verb) ? { verb: lower(verb), rest: rest.join(' '), har: supine ? 'har ' : '' } : null;
}

const stems = (company: string, sv: boolean): Record<Question['key'], string> => ({
    why: sv ? `${company} lockar mig eftersom` : `${company} appeals to me because`,
    role: sv ? 'Det som lockar mest med rollen är' : 'What appeals to me most about the role is',
    extra: sv ? 'Jag har även' : 'I have also'
});

/** Completes the stem with your words. A sentence you wrote in full is left as you wrote it. */
function finish(answer: string, stem: string, key: Question['key']): string {
    const own = answer.trim().replace(/\s*\n\s*/g, ' ');
    if (!own) return '';
    const ended = /[.!?]$/.test(own) ? own : `${own}.`;
    if (/^(jag|det som|i |what |my )/i.test(ended) || ended.startsWith(stem.split(' ')[0] ?? stem)) return ended;
    // "Jag har även" only fits an answer that starts mid-sentence
    if (key === 'extra' && !/^\p{Ll}/u.test(ended)) return ended;
    const rest = key === 'why' ? ended.replace(/^(eftersom|because|för att)\s+/i, '') : ended;
    return `${stem} ${lower(rest)}`;
}

const noNotes = (value: string): string => value.replace(/\s*\([^)]*\)/g, '').trim();

type Kind = 'work' | BankKind;

/** Between equally relevant examples, a job says more than a project, and a project more than a course. */
const WEIGHT: Record<Kind, number> = { work: 3, project: 2, skill: 1, course: 0 };

const sameTitle = (a: string, b: string): boolean => noNotes(a).toLowerCase() === noNotes(b).toLowerCase();

/** CV entries and your notes as one pool; a note about something already on the CV adds its lines to it. */
function candidates(cv: CvData, lang: CvLang): { e: Entry; kind: Kind }[] {
    const pool: { e: Entry; kind: Kind }[] = [
        ...cv.experience.map(e => ({ e, kind: 'work' as const })),
        ...cv.projects.map(e => ({ e, kind: 'project' as const }))
    ];
    for (const note of notesFor(cv.bank, lang)) {
        const same = pool.find(x => sameTitle(x.e.title, note.e.title));
        if (same)
            same.e = {
                ...same.e,
                text: [...new Set([...same.e.text.split('\n'), ...note.e.text.split('\n')])].join('\n')
            };
        else pool.push({ e: note.e, kind: note.kind });
    }
    return pool;
}

/** Up to two things that show what the ad asks for; without a match, only the strongest one. */
function examples(cv: CvData, have: string[], lang: CvLang): string[] {
    const sv = lang === 'sv';
    const wanted = new Set(have);
    const matches = (value: string): number => findSkills(value).filter(s => wanted.has(s)).length;
    const score = (e: Entry): number => matches(`${e.title} ${e.org} ${e.text}`) * 2 + (/\d/.test(e.text) ? 1 : 0);
    // A skill note is a list of things done, so it is read sentence by sentence and needs one that starts with a verb
    const sentences = (value: string): string[] =>
        value
            .split(/\n|(?<=[.!?])\s+/)
            .map(l =>
                l
                    .replace(/^\s*[-–•*]\s*/, '')
                    .replace(/\.$/, '')
                    .trim()
            )
            .filter(Boolean);
    const all = candidates(cv, lang)
        .filter(x => x.e.text.trim() && (x.kind !== 'skill' || sentences(x.e.text).some(l => action(l, lang))))
        .sort((a, b) => score(b.e) - score(a.e) || WEIGHT[b.kind] - WEIGHT[a.kind]);
    const relevant = all.filter(x => matches(`${x.e.title} ${x.e.org} ${x.e.text}`) > 0);

    const named = new Set<string>();
    return (relevant.length ? relevant.slice(0, 2) : all.slice(0, 1)).map(({ e, kind }) => {
        const work = kind === 'work';
        const title = noNotes(e.title);
        const summer = /sommar|summer/i.test(e.title);
        const thesis = /examensarbete|thesis/i.test(e.title);
        const where = work
            ? sv
                ? `${summer ? 'under sommarjobbet' : `som ${lower(title)}`} hos ${e.org}`
                : `${summer ? 'in my summer job' : `as ${lower(title)}`} at ${e.org}`
            : kind === 'course'
              ? sv
                  ? `i kursen ${title}`
                  : `in the course ${title}`
              : thesis
              ? sv
                  ? 'i mitt examensarbete'
                  : 'in my thesis'
              : sv
                ? `i projektet ${title}`
                : `in the project ${title}`;
        const lines = byScore(sentences(e.text), matches);
        // Notes often open with a description; the first thing you did reads better
        const first = (kind === 'skill' || kind === 'course' ? lines.find(l => action(l, lang)) : undefined) ?? lines[0] ?? '';
        // Each skill is pointed out once
        const used = findSkills(`${e.title} ${e.org} ${e.text}`)
            .filter(skill => wanted.has(skill) && !named.has(skill))
            .slice(0, 2);
        used.forEach(skill => named.add(skill));
        const skills = list(used, sv ? 'och' : 'and');

        const done = action(first, lang);
        if (kind === 'skill' && done) {
            named.add(e.title);
            const rest = noNotes(done.rest);
            return sv
                ? `Med ${e.title} ${done.har ? 'har jag' : `${done.verb} jag`} bland annat ${done.har ? `${done.verb} ` : ''}${rest}.`
                : `With ${e.title}, I ${done.verb} ${rest}.`;
        }
        if (!done) return `${capital(where)}: ${first}.`;
        if (sv) {
            return skills
                ? `${skills} använde jag ${where}, där jag ${done.verb} ${done.rest}.`
                : `${capital(where)} ${done.har ? `har jag ${done.verb}` : `${done.verb} jag`} ${done.rest}.`;
        }
        return skills
            ? `I used ${skills} ${where}, where I ${done.verb} ${done.rest}.`
            : `${capital(where)}, I ${done.verb} ${done.rest}.`;
    });
}

/** The name of a finished degree; nothing while it is still ongoing. */
function degree(cv: CvData, sv: boolean): string {
    const entry = cv.education.find(e => e.title.trim());
    if (!entry || /\b(nu|now|present|pågående|ongoing)\b/i.test(entry.period)) return '';
    const end = Number(entry.period.match(/(19|20)\d{2}/g)?.pop());
    if (end > new Date().getFullYear()) return '';
    const name = noNotes(entry.title);
    if (sv) return /examen/i.test(name) ? `en ${lower(name)}` : '';
    return /bachelor|master|[bm]\.?sc/i.test(name) ? name : '';
}

export function tailorLetter(job: Job, cv: CvData, lang: CvLang, answers?: Answers): Letter {
    const sv = lang === 'sv';
    const { have } = matchSkills(job, cv);
    const skills = list(have.slice(0, 4), sv ? 'och' : 'and');
    // The ad's title, translated when the letter is in the other language
    const role = (answers?.title || job.title).trim();
    const company = job.company.trim() || (sv ? '[företaget]' : '[the company]');
    const shown = examples(cv, have, lang);

    // A short title reads well inside a sentence; a long one is quoted as it is
    const short = role.length <= 45 && !/[,|–(]/.test(role);
    const wanted = short
        ? sv
            ? `en ${lower(role)}`
            : `${/^[aeio]/i.test(role) ? 'an' : 'a'} ${lower(role)}`
        : `”${role}”`;
    const exam = degree(cv, sv);
    const asked = sv ? `${skills}, som ni lyfter fram i annonsen` : `${skills}, which your ad highlights`;
    let brings = '';
    if (exam && skills) {
        brings = sv
            ? `Jag har ${exam} och har arbetat med ${asked}.`
            : `My degree is ${exam}, and I have worked with ${asked}.`;
    } else if (exam) brings = sv ? `Jag har ${exam}.` : `My degree is ${exam}.`;
    else if (skills) brings = sv ? `Jag har arbetat med ${asked}.` : `I have worked with ${asked}.`;
    const opening = [
        sv
            ? `Ni söker ${wanted}, och det är en roll jag gärna vill ha.`
            : `You are looking for ${wanted}, and it is a role I would very much like.`,
        brings
    ]
        .filter(Boolean)
        .join(' ');
    const next = sv
        ? 'Jag berättar gärna mer i ett samtal om hur jag kan bidra i ert team.'
        : 'I would welcome the chance to talk about how I can contribute to your team.';

    const stem = stems(company, sv);
    const own = (key: Question['key']): string => finish(answers?.[key] ?? '', stem[key], key);
    return {
        company: job.company.trim(),
        role,
        recipient: job.contactName,
        greeting: '',
        body: [opening, shown.join(' '), own('extra'), [own('why'), own('role')].filter(Boolean).join(' '), next]
            .filter(Boolean)
            .join('\n\n'),
        closing: ''
    };
}

const clip = (value: string): string => (value.length > 150 ? `${value.slice(0, 147).trimEnd()}…` : value);

/** The questions for one ad, each with the lines from it worth answering. */
export function questions(job: Job, cv: CvData, lang: CvLang): Question[] {
    const { have, off, lack } = matchSkills(job, cv);
    const company = job.company.trim() || 'the company';
    const sv = lang === 'sv';
    const stem = stems(company, sv);
    const about = job.about.split(/(?<=[.!?])\s+/).filter(v => v.length > 30);
    const covered = new Set([...have, ...off]);
    const open = [...job.requirements, ...job.merits].filter(line => !findSkills(line).some(s => covered.has(s)));
    const tips = (lines: string[]): string[] => [...new Set(lines.filter(Boolean))].slice(0, 6).map(clip);
    const where = [job.location, job.workplace, job.employment, job.hours].filter(Boolean).join(' · ');

    return [
        {
            key: 'extra',
            label: 'Something they ask for that your CV does not show',
            stem: stem.extra,
            placeholder: sv
                ? 'läst en kurs i molntjänster och vill lära mig mer'
                : 'taken a cloud course and want to learn more',
            tips: tips([
                ...(/säkerhetsprövning|säkerhetsklass|medborgarskap|security clearance|citizenship/i.test(job.text)
                    ? ['The ad mentions security vetting or citizenship: say that you meet it, if you do.']
                    : []),
                ...(lack.length ? [`Skills: ${lack.join(', ')}`] : []),
                ...open,
                job.experience,
                job.education,
                job.licence
            ])
        },
        {
            key: 'why',
            label: `Why ${company}?`,
            stem: stem.why,
            placeholder: sv ? 'ni bygger verktyg som folk använder varje dag' : 'you build tools people use every day',
            tips: tips([...about, ...job.perks, job.companySize])
        },
        {
            key: 'role',
            label: 'What appeals to you in the work?',
            stem: stem.role,
            placeholder: sv ? 'att få ta ansvar hela vägen till drift' : 'owning things all the way to production',
            tips: tips([...job.duties, where])
        }
    ];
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
    const skipped = new Set(data.skipped[job.id]);
    const asked = new Set(
        [...job.must, ...job.nice, ...job.mentioned]
            .filter(s => !isSoft(s) && !skipped.has(s))
            .map(s => s.toLowerCase())
    );
    const score = (value: string): number => findSkills(value).filter(s => asked.has(s.toLowerCase())).length;
    const changes: string[] = [];

    const bullets = (e: Entry): Entry => ({ ...e, text: byScore(e.text.split('\n'), score).join('\n') });
    const experience = data.experience.map(bullets);
    const whole = (e: Entry): number => score(`${e.title} ${e.org} ${e.text}`);
    const notes = notesFor(data.bank, data.lang);
    const onCv = [...data.experience, ...data.projects];
    // The best of the CV's and your imported projects: at least four places, never fewer than the CV already uses.
    // Ties keep the CV's own first.
    const imported = notes
        .filter(n => n.kind === 'project' && whole(n.e) > 0 && !onCv.some(e => sameTitle(e.title, n.e.title)))
        .map(n => ({ ...n.e, text: n.e.text.split(/(?<=[.!?])\s+|\n/).join('\n') }));
    const picked = byScore([...data.projects, ...imported], whole).slice(0, Math.max(4, data.projects.length));
    const projects = picked.map(bullets);
    imported.filter(e => picked.includes(e)).forEach(e => changes.push(`“${e.title}” added from your imports`));
    data.projects
        .filter(e => !picked.includes(e))
        .forEach(e => changes.push(`“${e.title}” left out, others match the ad better`));
    if (projects[0] && projects[0].title !== data.projects[0]?.title)
        changes.push(`“${projects[0].title}” is first among projects`);

    const lines = data.fields.skills.split('\n').map(line => {
        const at = line.indexOf(':') + 1;
        // Commas inside brackets belong to the skill
        const items = line
            .slice(at)
            .split(/,(?![^()]*\))/)
            .map(v => v.trim())
            .filter(Boolean);
        return `${line.slice(0, at)}${at ? ' ' : ''}${byScore(items, score).join(', ')}`;
    });
    // Skills your notes show and the ad asks for, but the list forgot
    const listed = new Set(findSkills(data.fields.skills));
    const forgotten = [...new Set(notes.flatMap(n => findSkills(`${n.e.title} ${n.e.org} ${n.e.text}`)))].filter(
        s => asked.has(s.toLowerCase()) && !listed.has(s)
    );
    if (forgotten.length) {
        lines.push(`${data.lang === 'sv' ? 'Övrigt' : 'Also'}: ${forgotten.join(', ')}`);
        changes.push(`added from your notes: ${forgotten.join(', ')}`);
    }
    const skills = byScore(lines, score).join('\n');
    const bare = (value: string): string => value.replace(/\s+/g, '');
    if (bare(skills) !== bare(data.fields.skills)) changes.push('skills the ad asks for come first');

    return { data: { ...data, fields: { ...data.fields, skills }, experience, projects }, changes };
}
