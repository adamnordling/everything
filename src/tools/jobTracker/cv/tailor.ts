/**
 * Drafts a letter for a saved job from three things only: the ad, the CV and the writer's own answers. Nothing is
 * claimed that the CV does not back up, and what only the writer can know is asked for, never made up.
 */
import { findSkills, isSoft } from '../skills';
import type { Job } from '../types';
import { notesFor, type BankKind, type Note } from './bank';
import { bulleted } from './fromImports';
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
    const notes = allNotes(cv);
    // Imports replace the CV's project list
    const entries = [...cv.experience, ...cv.education, ...(notes.length ? [] : cv.projects), ...notes.map(n => n.e)];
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
    const supine =
        lang === 'sv' &&
        /^(?!resultat$)((med)?\p{L}+(at|it)|byggt|gjort|lagt|satt|lett|styrt|kört|driftsatt|använt|utfört|genomfört)$/iu.test(
            verb
        );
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

/**
 * The projects, skills and courses to choose from. Once you have imported any, they replace the CV's own project
 * list; a project on both keeps the CV's wording, since that is the one you edit.
 */
function sources(cv: CvData, lang: CvLang): { e: Entry; kind: Kind }[] {
    const notes = notesFor(cv.bank, lang);
    if (!notes.length) return cv.projects.map(e => ({ e, kind: 'project' as const }));
    return notes.map(({ e, kind }) => ({
        e: (kind === 'project' && cv.projects.find(p => sameTitle(p.title, e.title))) || e,
        kind
    }));
}

/** Words shared by two texts, as a share of the shorter one: a course often retells a project. */
function overlap(a: string, b: string): number {
    const words = (value: string): Set<string> => new Set(value.toLowerCase().match(/[\p{L}\d+#-]{5,}/gu));
    const [one, two] = [words(a), words(b)];
    const shared = [...one].filter(w => two.has(w)).length;
    return shared / (Math.min(one.size, two.size) || 1);
}

/** Up to four things that show what the ad asks for; without a match, only the strongest one. */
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
    const all = [...cv.experience.map(e => ({ e, kind: 'work' as Kind })), ...sources(cv, lang)]
        .filter(x => x.e.text.trim() && (x.kind !== 'skill' || sentences(x.e.text).some(l => action(l, lang))))
        .sort((a, b) => score(b.e) - score(a.e) || WEIGHT[b.kind] - WEIGHT[a.kind]);
    const relevant = all.filter(x => matches(`${x.e.title} ${x.e.org} ${x.e.text}`) > 0);

    const named = new Set<string>();
    // The same work told twice is picked once
    const chosen: typeof relevant = [];
    for (const next of relevant) {
        const repeats = chosen.some(
            c =>
                overlap(c.e.text, next.e.text) > 0.35 ||
                [c, next].every(x => /examensarbete|thesis/i.test(x.e.title))
        );
        const asked = (e: Entry): string[] => findSkills(`${e.title} ${e.org} ${e.text}`).filter(s => wanted.has(s));
        const covered = new Set(chosen.flatMap(c => asked(c.e)));
        const nothingNew =
            (next.kind === 'skill' || next.kind === 'course') && asked(next.e).every(s => covered.has(s));
        if (!repeats && !nothingNew && chosen.length < 4) chosen.push(next);
    }
    // A thin match still gets two examples: the strongest of the rest
    for (const next of all) {
        if (chosen.length >= 2) break;
        const repeats = chosen.some(c => c === next || overlap(c.e.text, next.e.text) > 0.35);
        if (!repeats) chosen.push(next);
    }
    return chosen.map(({ e, kind }, i) => {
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
        const first = lines.find(l => action(l, lang)) ?? lines[0] ?? '';
        // Each skill is pointed out once
        const used = findSkills(`${e.title} ${e.org} ${e.text}`)
            .filter(skill => wanted.has(skill) && !named.has(skill))
            .slice(0, 2);
        used.forEach(skill => named.add(skill));
        // Not announced first when the sentence itself names it
        const said = new Set(findSkills(first));
        const skills = list(
            used.filter(skill => !said.has(skill)),
            sv ? 'och' : 'and'
        );

        const done = action(first, lang);
        if (kind === 'skill' && done) {
            named.add(e.title);
            const rest = noNotes(done.rest);
            return sv
                ? `Inom ${e.title} ${done.har ? 'har jag' : `${done.verb} jag`} bland annat ${done.har ? `${done.verb} ` : ''}${rest}.`
                : `With ${e.title}, I ${done.verb} ${rest}.`;
        }
        if (!done) return `${capital(where)}: ${first}.`;
        const { verb, rest, har } = done;
        if (sv) {
            const v2 = har ? `har jag ${verb}` : `${verb} jag`;
            if (i === 2 && skills) return `${capital(where)} fick jag arbeta med ${skills} när jag ${har}${verb} ${rest}.`;
            if (i === 3) return `Till sist ${v2} ${rest} ${where}.`;
            return skills && i !== 1
                ? `${skills} använde jag ${where}, där jag ${har}${verb} ${rest}.`
                : `${capital(where)} ${v2} ${rest}.`;
        }
        if (i === 2 && skills) return `${capital(where)} I worked with ${skills} when I ${verb} ${rest}.`;
        if (i === 3) return `I also ${verb} ${rest} ${where}.`;
        return skills && i !== 1
            ? `I used ${skills} ${where}, where I ${verb} ${rest}.`
            : `${capital(where)}, I ${verb} ${rest}.`;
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
    const brand = (job.company.trim().split(/\s+/)[0] ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const titled = (answers?.title || job.title).trim();
    const role = brand
        ? titled.replace(new RegExp(`\\s*(\\s(till|hos|åt|at|to)\\s|[-–|,@])\\s*${brand}.*$`, 'i'), '') || titled
        : titled;
    const company = job.company.trim() || (sv ? '[företaget]' : '[the company]');
    const shown = examples(cv, have, lang);

    // A short title reads well inside a sentence; a long one is quoted as it is
    const short = role.length <= 45 && !/[,|–(/]/.test(role);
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
            ? `Ni söker ${wanted}, och jag vill gärna ta den rollen hos ${company}.`
            : `You are looking for ${wanted}, and I would very much like to take on that role at ${company}.`,
        brings
    ]
        .filter(Boolean)
        .join(' ');
    const next = sv
        ? 'Jag berättar gärna mer i ett samtal om hur jag kan bidra i ert team.'
        : 'I would welcome the chance to talk about how I can contribute to your team.';

    // Without a matching skill, say what carries over instead
    const general = sv
        ? 'Det jag framför allt tar med mig är vanan att ta något från idé till fungerande system och att sätta mig in i nya tekniker när uppgiften kräver det.'
        : 'What I bring above all is the habit of taking something from idea to working system, and of learning new technology when the task calls for it.';
    // Replaced by your own answers as soon as you write one
    const aim = sv
        ? 'Jag söker en roll där jag får bygga saker som används på riktigt, ta ansvar för dem och lära mig av erfarna kollegor.'
        : 'I am looking for a role where I can build things that are really used, take responsibility for them and learn from experienced colleagues.';

    const stem = stems(company, sv);
    const own = (key: Question['key']): string => finish(answers?.[key] ?? '', stem[key], key);
    return {
        company: job.company.trim(),
        role,
        recipient: job.contactName,
        greeting: '',
        body: [opening, have.length ? '' : general, shown.slice(0, 2).join(' '), shown.slice(2).join(' '), own('extra'), [own('why'), own('role')].filter(Boolean).join(' ') || aim, next]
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
    // The four that fit the job best; equal ones keep your order
    const pool = notes.filter(n => n.kind === 'project').map(n => bulleted(n.e));
    const own = (title: string): Entry | undefined => data.projects.find(p => sameTitle(p.title, title));
    // A new graduate's thesis stays whatever the job asks for
    const thesis = pool.find(e => /examensarbete|thesis/i.test(e.title));
    const best = byScore(
        pool.filter(e => e !== thesis),
        whole
    );
    const picked = pool.length
        ? [...(thesis ? [thesis] : []), ...best].slice(0, 4).map(e => own(e.title) ?? e)
        : data.projects;
    const projects = byScore(pool.length ? picked : picked.map(bullets), whole);
    picked.filter(e => !own(e.title)).forEach(e => changes.push(`“${e.title}” added from your imports`));
    data.projects
        .filter(p => !picked.some(e => sameTitle(e.title, p.title)))
        .forEach(e => changes.push(`“${e.title}” left out`));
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
    const skills = lines.join('\n');
    const bare = (value: string): string => value.replace(/\s+/g, '');
    if (bare(skills) !== bare(data.fields.skills)) changes.push('skills the ad asks for come first in their group');

    return { data: { ...data, fields: { ...data.fields, skills }, experience, projects }, changes };
}
