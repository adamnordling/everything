/**
 * Reads pasted notes about courses, projects and skills that are not on the CV. Two shapes work, mixed freely:
 * "Title | tools", a year and one line per thing done; or a skill's name followed by what you did with it.
 */
import { findSkills } from '../skills';
import type { Entry } from './cvDocument';

export interface Note {
    e: Entry;
    /** True for a description of a skill rather than of a project. */
    skill: boolean;
}

const YEARS = /^((19|20)\d{2})(\s*[–-]\s*((19|20)\d{2}|nu|now))?$/i;

/** A short line that only names a skill, not something done with it ("Byggde API i Express"). */
const isSkillName = (line: string): boolean =>
    line.length <= 30 &&
    line.split(' ').length <= 3 &&
    !/[.!?,]$/.test(line) &&
    !/^(built|wrote|\p{L}+(ed|de|te))\s/iu.test(line) &&
    findSkills(line).length > 0;

export function parseNotes(text: string): Note[] {
    const blocks: string[][] = [[]];
    for (const raw of text.split('\n')) {
        const line = raw.trim();
        const current = blocks[blocks.length - 1] as string[];
        // A new block starts after an empty line, at "Title | tools", at a skill's name and at "Skill: …"
        const prefixed = /^([^:]{1,30}):\s+(.+)$/.exec(line);
        // "Web development:" heads a block even when it is not a skill this tool knows
        const header = /^([^:]{1,30}):$/.exec(line)?.[1];
        const starts =
            line.includes(' | ') ||
            Boolean(header) ||
            isSkillName(line) ||
            Boolean(prefixed && isSkillName(prefixed[1] ?? ''));
        if (!line || (starts && current.length)) blocks.push([]);
        if (!line) continue;
        const target = blocks[blocks.length - 1] as string[];
        if (prefixed && isSkillName(prefixed[1] ?? '')) target.push(prefixed[1] ?? '', prefixed[2] ?? '');
        else target.push(header ? `${header}:` : line);
    }

    return blocks
        .filter(lines => lines.length > 1)
        .map(([head = '', ...rest]) => {
            const [title = '', org = ''] = head
                .replace(/:$/, '')
                .split(' | ')
                .map(v => v.trim());
            const period = rest.find(l => YEARS.test(l)) ?? '';
            const body = rest.filter(l => l !== period);
            return {
                skill: !org && (head.endsWith(':') || isSkillName(title)),
                e: { title, org, place: '', period, gpa: '', text: body.join('\n') }
            };
        });
}
