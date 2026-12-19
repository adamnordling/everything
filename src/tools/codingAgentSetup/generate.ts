import combined from './presets/combined.md?raw';
import karpathy from './presets/karpathy.md?raw';
import ponytail from './presets/ponytail.md?raw';
import adhd from './presets/adhd.md?raw';
import statusLine from './presets/statusline.txt?raw';
import findDocs from './presets/find-docs.md?raw';
import findDocsOriginal from './presets/find-docs-original.md?raw';
import type { Ctx7Mode } from './options';

export type PresetId = 'combined' | 'karpathy' | 'ponytail' | 'adhd';

export interface Preset {
    id: PresetId;
    label: string;
    help: string;
    repos: string[];
    content: string;
}

const KARPATHY = 'multica-ai/andrej-karpathy-skills';
const PONYTAIL = 'DietrichGebert/ponytail';
const ADHD = 'ayghri/i-have-adhd';

/** Habits in my own CLAUDE.md that others may not share. `starts` is the line each one removes. */
export const RULES = [
    {
        id: 'comments',
        label: 'Minimal comments',
        help: 'Short JSDoc and "why" comments only, never the obvious.',
        starts: '- Minimal comments only'
    },
    {
        id: 'no-checks',
        label: 'No local execution',
        help: 'Claude never runs tests, linters, builds, package managers or dev servers, never curls localhost and never writes browser scripts. You verify yourself.',
        starts: '- **No local execution:**'
    },
    {
        id: 'radar',
        label: 'Improvement radar',
        help: 'Problems spotted in touched code are flagged in one line, not silently fixed.',
        starts: '  1. *(Only if spotted'
    },
    {
        id: 'commit-message',
        label: 'Commit message',
        help: 'Every coding reply ends with a Conventional Commit message to copy.',
        starts: '  2. One ready-to-copy'
    }
];

export function claudeMd(preset: Preset, rules: readonly string[], ctx7: Ctx7Mode): string {
    if (preset.id !== 'combined') return preset.content;
    const dropped = RULES.filter(r => !rules.includes(r.id));
    const closer = rules.includes('radar') || rules.includes('commit-message');
    const filtered = preset.content
        .split('\n')
        .filter(line => !dropped.some(r => line.startsWith(r.starts)))
        // Nothing left to introduce
        .filter(line => closer || !line.startsWith('- **End of coding responses:**'))
        .join('\n');
    // The commit message moves up when the radar line is gone
    const content = rules.includes('radar')
        ? filtered
        : filtered.replace('  2. One ready-to-copy', '  1. One ready-to-copy');
    return ctx7 === 'none' ? content.replace(' (verify unfamiliar framework APIs with `ctx7`)', '') : content;
}

export const PRESETS: Preset[] = [
    {
        id: 'combined',
        label: 'My pick',
        help: 'My own CLAUDE.md: Karpathy skills, ponytail and i-have-adhd merged, plus a few habits of mine you can switch off below.',
        repos: [KARPATHY, PONYTAIL, ADHD],
        content: combined
    },
    {
        id: 'karpathy',
        label: 'Karpathy',
        help: 'Think first, keep it simple, change only what you must, verify against a goal.',
        repos: [KARPATHY],
        content: karpathy
    },
    {
        id: 'ponytail',
        label: 'Ponytail',
        help: 'The lazy senior developer: the best code is the code never written.',
        repos: [PONYTAIL],
        content: ponytail
    },
    {
        id: 'adhd',
        label: 'i-have-adhd',
        help: 'Output shaped to act on: next action first, numbered steps, no filler.',
        repos: [ADHD],
        // The frontmatter belongs to the skill, not to a CLAUDE.md
        content: adhd.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n\s*/, '')
    }
];

export interface SetupFile {
    /** Relative to the Claude config folder, `~/.claude`. */
    path: string;
    content: string;
}

export function buildFiles(markdown: string, settings: string, ctx7: Ctx7Mode, statusline: boolean): SetupFile[] {
    const files: SetupFile[] = [
        { path: 'CLAUDE.md', content: markdown },
        { path: 'settings.json', content: settings }
    ];
    if (statusline) files.push({ path: 'statusline.mjs', content: statusLine });
    if (ctx7 !== 'none') {
        files.push({ path: 'skills/find-docs/SKILL.md', content: ctx7 === 'global' ? findDocs : findDocsOriginal });
    }
    return files;
}

const END = 'CLAUDE_SETUP_EOF';

/** A script that writes the files into `~/.claude`, keeping a timestamped copy of anything it replaces. */
export function buildScript(files: SetupFile[], ctx7: Ctx7Mode, platform: 'bash' | 'powershell'): string {
    const body = (content: string): string => content.replace(/\r\n/g, '\n').replace(/\n$/, '');

    if (platform === 'powershell') {
        const lines = [
            `$ErrorActionPreference = "Stop"`,
            `$dir = if ($env:CLAUDE_CONFIG_DIR) { $env:CLAUDE_CONFIG_DIR } else { Join-Path $HOME ".claude" }`,
            `$stamp = Get-Date -Format "yyyyMMdd-HHmmss"`,
            `function Save-File($name, $content) {`,
            `    $path = Join-Path $dir $name`,
            `    New-Item -ItemType Directory -Force -Path (Split-Path $path) | Out-Null`,
            `    if (Test-Path $path) { Copy-Item $path "$path.bak-$stamp" }`,
            `    [IO.File]::WriteAllText($path, $content + "\`n")`,
            `    Write-Host "Wrote $path"`,
            `}`
        ];
        if (ctx7 === 'global') lines.push('npm install -g ctx7');
        // WriteAllText, because Windows PowerShell's Out-File adds a byte order mark
        for (const f of files) lines.push(`Save-File "${f.path}" @'\n${body(f.content)}\n'@`);
        if (ctx7 !== 'none') {
            lines.push(
                `if (Test-Path (Join-Path $dir "rules/context7.md")) { Write-Warning "Delete $dir/rules/context7.md: the find-docs skill replaces it." }`
            );
        }
        return lines.join('\n');
    }

    const lines = [
        `#!/usr/bin/env bash`,
        `set -euo pipefail`,
        `dir="\${CLAUDE_CONFIG_DIR:-$HOME/.claude}"`,
        `stamp="$(date +%Y%m%d-%H%M%S)"`,
        `save() {`,
        `    mkdir -p "$(dirname "$dir/$1")"`,
        `    if [ -f "$dir/$1" ]; then cp "$dir/$1" "$dir/$1.bak-$stamp"; fi`,
        `    cat > "$dir/$1"`,
        `    echo "Wrote $dir/$1"`,
        `}`
    ];
    if (ctx7 === 'global') lines.push('npm install -g ctx7');
    for (const f of files) lines.push(`save "${f.path}" << '${END}'\n${body(f.content)}\n${END}`);
    if (ctx7 !== 'none') {
        lines.push(
            `if [ -f "$dir/rules/context7.md" ]; then echo "Delete $dir/rules/context7.md: the find-docs skill replaces it."; fi`
        );
    }
    return lines.join('\n');
}
