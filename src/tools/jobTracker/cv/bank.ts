/**
 * Courses, projects and skills that are not on the CV, saved as separate items with a text per language. Pasted
 * notes come in two shapes, mixed freely: "Title | tools", a year and one line per thing done; or a skill's name
 * followed by what you did with it.
 */
import { findSkills } from '../skills';
import type { CvLang, Entry } from './cvDocument';

export type BankKind = 'skill' | 'project' | 'course';

export interface BankItem {
    kind: BankKind;
    org: string;
    period: string;
    title: Record<CvLang, string>;
    text: Record<CvLang, string>;
}

/** One item read in one language. */
export interface Note {
    e: Entry;
    kind: BankKind;
}

const LANGS: CvLang[] = ['sv', 'en'];
const YEARS = /^((19|20)\d{2})(\s*[–-]\s*((19|20)\d{2}|nu|now))?$/i;
/** "Web development:" heads a block even when it is not a skill this tool knows. */
const HEADER = /^([^:]{1,80}):$/;

/** A short line that only names a skill, not something done with it ("Byggde API i Express"). */
const isSkillName = (line: string): boolean =>
    line.length <= 30 &&
    line.split(' ').length <= 3 &&
    !/[.!?,]$/.test(line) &&
    !/^(built|wrote|\p{L}+(ed|de|te))\s/iu.test(line) &&
    findSkills(line).length > 0;

/** The kind is a guess, used only where you have not said. */
function parseNotes(pasted: string): Note[] {
    const blocks: string[][] = [[]];
    for (const raw of pasted.split('\n')) {
        const line = raw.trim();
        const current = blocks[blocks.length - 1] as string[];
        const loneHeader = current.length === 1 && (HEADER.test(current[0] ?? '') || isSkillName(current[0] ?? ''));
        // A new block starts after an empty line, at "Title | tools", at a skill's name and at "Skill: …"
        const prefixed = /^([^:]{1,30}):\s+(.+)$/.exec(line);
        const starts =
            line.includes(' | ') ||
            HEADER.test(line) ||
            isSkillName(line) ||
            Boolean(prefixed && isSkillName(prefixed[1] ?? ''));
        if ((!line && !loneHeader) || (starts && current.length)) blocks.push([]);
        if (!line) continue;
        const target = blocks[blocks.length - 1] as string[];
        if (prefixed && isSkillName(prefixed[1] ?? '')) target.push(prefixed[1] ?? '', prefixed[2] ?? '');
        else target.push(line);
    }

    return blocks
        .filter(lines => lines.length > 0)
        .map(([head = '', ...rest]) => {
            const [title = '', org = ''] = head
                .replace(/:$/, '')
                .split(' | ')
                .map(v => v.trim());
            const period = rest.find(l => YEARS.test(l)) ?? '';
            const body = rest.filter(l => l !== period);
            return {
                kind: !org && (head.endsWith(':') || isSkillName(title)) ? ('skill' as const) : ('project' as const),
                e: { title, org, place: '', period, gpa: '', text: body.join('\n') }
            };
        });
}

/** Adds pasted notes; one with a name already saved fills in that item. Returns how many were read. */
export function addNotes(bank: BankItem[], pasted: string, lang: CvLang, chosen?: BankKind): number {
    const notes = parseNotes(pasted);
    for (const { e, kind: guessed } of notes) {
        const kind = chosen ?? guessed;
        const name = e.title.toLowerCase();
        let item = bank.find(i => i.kind === kind && LANGS.some(l => i.title[l].toLowerCase() === name));
        if (!item) {
            item = { kind, org: e.org, period: e.period, title: { sv: '', en: '' }, text: { sv: '', en: '' } };
            bank.push(item);
        }
        item.org ||= e.org;
        item.period ||= e.period;
        item.title[lang] ||= e.title;
        item.text[lang] = [...new Set([...item.text[lang].split('\n'), ...e.text.split('\n')])]
            .filter(Boolean)
            .join('\n');
    }
    return notes.length;
}

export function notesFor(bank: BankItem[], lang: CvLang): Note[] {
    const other = lang === 'sv' ? 'en' : 'sv';
    return bank
        .filter(i => i.text[lang].trim())
        .map(i => ({
            kind: i.kind,
            e: {
                title: i.title[lang] || i.title[other],
                org: i.org,
                place: '',
                period: i.period,
                gpa: '',
                text: i.text[lang]
            }
        }));
}

const str = (value: unknown): string => (typeof value === 'string' ? value : '');
const pair = (value: unknown): Record<CvLang, string> => {
    const v = (value ?? {}) as Record<string, unknown>;
    return { sv: str(v['sv']), en: str(v['en']) };
};

/** Reads what was saved; the earlier format was one free text per language. */
export function readBank(raw: unknown): BankItem[] {
    if (Array.isArray(raw)) {
        return raw.map(value => {
            const v = (value ?? {}) as Record<string, unknown>;
            return {
                // Entries saved before courses existed only said whether they were a skill
                kind:
                    v['kind'] === 'course' || v['kind'] === 'project'
                        ? v['kind']
                        : v['kind'] === 'skill' || v['skill'] === true
                          ? 'skill'
                          : 'project',
                org: str(v['org']),
                period: str(v['period']),
                title: pair(v['title']),
                text: pair(v['text'])
            };
        });
    }
    const bank: BankItem[] = [];
    const old = pair(raw);
    LANGS.forEach(lang => {
        addNotes(bank, old[lang], lang);
    });
    return bank;
}
