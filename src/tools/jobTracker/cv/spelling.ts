/** Spelling and grammar through LanguageTool's free public service. Only written text is sent, never contact details. */
import type { CvContent, CvLang, DocKind } from './cvDocument';

interface Match {
    message: string;
    offset: number;
    length: number;
    replacements: { value: string }[];
}

export async function checkSpelling(content: CvContent, lang: CvLang, doc: DocKind): Promise<string[]> {
    const f = content.fields;
    const entries = [...content.experience, ...content.education, ...content.projects];
    const written =
        doc === 'letter'
            ? [f.greeting, f.body, f.closing]
            : [f.headline, f.summary, ...entries.flatMap(e => [e.title, e.text])];
    // The service accepts 20,000 characters per request
    const text = written
        .filter(v => v.trim())
        .join('\n')
        .slice(0, 20000);
    if (!text) return [];

    const response = await fetch('https://api.languagetool.org/v2/check', {
        method: 'POST',
        body: new URLSearchParams({ text, language: lang === 'sv' ? 'sv' : 'en-US' }),
        signal: AbortSignal.timeout(30_000)
    });
    if (!response.ok) throw new Error(`LanguageTool returned HTTP ${response.status}`);
    const { matches } = (await response.json()) as { matches: Match[] };

    // Tool and product names are not spelling mistakes
    const known = new Set(
        `${f.skills} ${content.projects.map(e => e.org).join(' ')}`.toLowerCase().match(/[\p{L}\d.+#]+/gu) ?? []
    );
    return matches.flatMap(m => {
        const word = text.slice(m.offset, m.offset + m.length);
        if (known.has(word.toLowerCase()) || /\p{Ll}\p{Lu}|\d/u.test(word)) return [];
        const better = m.replacements[0]?.value;
        return [`“${word}”${better ? ` → “${better}”` : ''}: ${m.message}`];
    });
}
