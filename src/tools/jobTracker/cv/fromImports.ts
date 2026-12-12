/** Writes the CV's skills and projects from your imports, and clears out what the built-in example put there. */
import { findSkills, groupOf, isSoft } from '../skills';
import { notesFor, type Note } from './bank';
import type { CvData, CvLang, Entry } from './cvDocument';
import { defaultSkills, hasDefaultSkills } from './defaults/profile';
import { EXAMPLES } from './cvExample';

const GROUPS_SV: Record<string, string> = {
    Languages: 'Programmering',
    'Cloud & DevOps': 'Moln och DevOps',
    Tools: 'Verktyg',
    Testing: 'Test',
    Practices: 'Arbetssätt',
    Other: 'Övrigt'
};

/** Headings for skill entries a general skill list cannot place. Names are matched in either language. */
const AREAS: { sv: string; en: string; names: RegExp }[] = [
    {
        sv: 'Programmering',
        en: 'Programming',
        names: /^(python|java|typescript & javascript|c\+\+|c|sql|bash)$/i
    },
    {
        sv: 'AI och data',
        en: 'AI and data',
        names: /^(deep learning|hyperparam|computer vision|datorseende|data mining|manifold|pandas|pyarrow)/i
    },
    {
        sv: 'Webb och backend',
        en: 'Web and backend',
        names: /^(backend|angular|flask|websockets|web scraping|webbskrapning|mongodb)/i
    },
    {
        sv: 'Drift och system',
        en: 'Operations and systems',
        names: /^(linux|docker|ci\/cd|cloudflare|sockets|cuda)/i
    },
    {
        sv: 'Säkerhet',
        en: 'Security',
        names: /^(web security|webbsäkerhet|crypto|krypto|firewalls|brandväggar|wireless|trådlös|wireshark|digital forensi)/i
    },
    {
        sv: 'Metod och design',
        en: 'Methods and design',
        names: /^(compiler|kompilator|bytecode|bytekod|design patterns|designmönster|formal|formell|scrum)/i
    }
];

function heading(name: string, lang: CvLang): string {
    const area = AREAS.find(a => a.names.test(name));
    if (area) return area[lang];
    const known = findSkills(name)[0];
    const group = known ? groupOf(known) : 'Other';
    return (lang === 'sv' && GROUPS_SV[group]) || group;
}

const examples = [EXAMPLES.sv, EXAMPLES.en];
const exampleEmployers = new Set(examples.flatMap(e => e.experience.map(x => x.org)));
const exampleGrades = new Set(examples.flatMap(e => e.education.map(x => x.gpa)).filter(Boolean));

/** One bullet per sentence. */
export const bulleted = (e: Entry): Entry => ({ ...e, text: e.text.split(/(?<=[.!?])\s+|\n/).join('\n') });

/** The names of your skill entries, grouped; without any, every skill your other imports mention. */
function skillLines(notes: Note[], lang: CvLang): string {
    const named = notes.filter(n => n.kind === 'skill').map(n => n.e.title);
    const names = named.length
        ? named
        : findSkills(notes.map(n => `${n.e.title} ${n.e.org} ${n.e.text}`).join('\n')).filter(s => !isSoft(s));
    const groups = new Map<string, string[]>();
    for (const name of names) {
        const title = heading(name, lang);
        groups.set(title, [...(groups.get(title) ?? []), name]);
    }
    const order = AREAS.map(a => a[lang]);
    const at = (title: string): number => (order.includes(title) ? order.indexOf(title) : order.length);
    return [...groups]
        .sort(([a], [b]) => at(a) - at(b))
        .map(([title, skills]) => `${title}: ${skills.join(', ')}`)
        .join('\n');
}

/** True when every project on the CV is one of your imports, so it is safe to write them again. */
export function builtFromImports(data: CvData): boolean {
    const titles = new Set(data.bank.flatMap(i => [i.title.sv, i.title.en]));
    return data.projects.length > 0 && data.projects.every(p => titles.has(p.title));
}

/** Changes `data` in place and says how many projects the CV now has; null without imports in its language. */
export function buildFromImports(data: CvData): number | null {
    const notes = notesFor(data.bank, data.lang);
    if (!notes.length) return null;
    // Without a job to choose by, the first four in your order
    const projects = notes.filter(n => n.kind === 'project').slice(0, 4);
    if (projects.length) data.projects = projects.map(n => bulleted(n.e));
    data.experience = data.experience.filter(e => !exampleEmployers.has(e.org));
    data.education = data.education.map(e => (exampleGrades.has(e.gpa) ? { ...e, gpa: '' } : e));
    // The default profile's own list is kept, in the right language
    data.fields.skills = hasDefaultSkills(data) ? defaultSkills(data.lang) : skillLines(notes, data.lang);
    return data.projects.length;
}
