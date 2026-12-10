export type CodeLanguageId =
    | 'auto'
    | 'typescript'
    | 'javascript'
    | 'python'
    | 'rust'
    | 'go'
    | 'csharp'
    | 'java'
    | 'cpp'
    | 'kotlin'
    | 'swift'
    | 'php'
    | 'ruby'
    | 'bash'
    | 'powershell'
    | 'sql'
    | 'lua'
    | 'css'
    | 'html'
    | 'yaml'
    | 'toml'
    | 'jsonc'
    | 'haskell';

export type CommentKind = 'line' | 'block' | 'doc' | 'license' | 'directive' | 'todo';

export interface CommentToken {
    id: number;
    kind: CommentKind;
    raw: string;
    innerText: string;
    prefix: string;
    suffix: string;
    start: number;
    end: number;
    startLine: number;
    endLine: number;
    indent: string;
    isStandaloneLine: boolean;
}

export interface StripOptions {
    keepLicenses: boolean;
    keepDirectives: boolean;
    keepDocs: boolean;
    keepTodos: boolean;
    keepShebang: boolean;
    collapseBlankLines: boolean;
    trimTrailingWhitespace: boolean;
}

export interface StripResult {
    output: string;
    tokens: CommentToken[];
    removedCount: number;
    keptCount: number;
    linesBefore: number;
    linesAfter: number;
    charsBefore: number;
    charsAfter: number;
}

export interface DiffLine {
    type: 'equal' | 'add' | 'del';
    oldLineNum: number | null;
    newLineNum: number | null;
    text: string;
}

export interface LanguageOption {
    id: Exclude<CodeLanguageId, 'auto'>;
    label: string;
    ext: string;
}

export const SUPPORTED_CODE_LANGUAGES: LanguageOption[] = [
    { id: 'typescript', label: 'TypeScript / TSX', ext: 'ts' },
    { id: 'javascript', label: 'JavaScript / JSX', ext: 'js' },
    { id: 'python', label: 'Python', ext: 'py' },
    { id: 'rust', label: 'Rust', ext: 'rs' },
    { id: 'go', label: 'Go', ext: 'go' },
    { id: 'csharp', label: 'C#', ext: 'cs' },
    { id: 'java', label: 'Java', ext: 'java' },
    { id: 'cpp', label: 'C / C++', ext: 'cpp' },
    { id: 'kotlin', label: 'Kotlin', ext: 'kt' },
    { id: 'swift', label: 'Swift', ext: 'swift' },
    { id: 'php', label: 'PHP', ext: 'php' },
    { id: 'ruby', label: 'Ruby', ext: 'rb' },
    { id: 'bash', label: 'Bash / Zsh / Shell', ext: 'sh' },
    { id: 'powershell', label: 'PowerShell', ext: 'ps1' },
    { id: 'sql', label: 'SQL', ext: 'sql' },
    { id: 'lua', label: 'Lua', ext: 'lua' },
    { id: 'html', label: 'HTML / XML / SVG', ext: 'html' },
    { id: 'css', label: 'CSS / SCSS', ext: 'css' },
    { id: 'yaml', label: 'YAML', ext: 'yml' },
    { id: 'toml', label: 'TOML / Dockerfile / INI', ext: 'toml' },
    { id: 'jsonc', label: 'JSONC (JSON with Comments)', ext: 'jsonc' },
    { id: 'haskell', label: 'Haskell', ext: 'hs' }
];

interface LangSyntaxConfig {
    linePrefixes: string[];
    blockPairs: Array<{ open: string; close: string; nested?: boolean }>;
    supportsBacktickString: boolean;
    supportsRegexLiteral: boolean;
    supportsTripleQuotes: boolean;
    supportsSingleQuoteString: boolean;
    supportsAngleVerbatim: boolean;
    supportsSqlDoubleSingleQuote: boolean;
    supportsRubyBeginEnd: boolean;
}

function getLangConfig(lang: Exclude<CodeLanguageId, 'auto'>): LangSyntaxConfig {
    switch (lang) {
        case 'javascript':
        case 'typescript':
            return {
                linePrefixes: ['//'],
                blockPairs: [{ open: '/*', close: '*/' }],
                supportsBacktickString: true,
                supportsRegexLiteral: true,
                supportsTripleQuotes: false,
                supportsSingleQuoteString: true,
                supportsAngleVerbatim: false,
                supportsSqlDoubleSingleQuote: false,
                supportsRubyBeginEnd: false
            };
        case 'python':
            return {
                linePrefixes: ['#'],
                blockPairs: [],
                supportsBacktickString: false,
                supportsRegexLiteral: false,
                supportsTripleQuotes: true,
                supportsSingleQuoteString: true,
                supportsAngleVerbatim: false,
                supportsSqlDoubleSingleQuote: false,
                supportsRubyBeginEnd: false
            };
        case 'rust':
            return {
                linePrefixes: ['//'],
                blockPairs: [{ open: '/*', close: '*/', nested: true }],
                supportsBacktickString: false,
                supportsRegexLiteral: false,
                supportsTripleQuotes: false,
                supportsSingleQuoteString: false,
                supportsAngleVerbatim: false,
                supportsSqlDoubleSingleQuote: false,
                supportsRubyBeginEnd: false
            };
        case 'go':
            return {
                linePrefixes: ['//'],
                blockPairs: [{ open: '/*', close: '*/' }],
                supportsBacktickString: true,
                supportsRegexLiteral: false,
                supportsTripleQuotes: false,
                supportsSingleQuoteString: true,
                supportsAngleVerbatim: false,
                supportsSqlDoubleSingleQuote: false,
                supportsRubyBeginEnd: false
            };
        case 'csharp':
        case 'java':
        case 'cpp':
            return {
                linePrefixes: ['//'],
                blockPairs: [{ open: '/*', close: '*/' }],
                supportsBacktickString: false,
                supportsRegexLiteral: false,
                supportsTripleQuotes: lang !== 'cpp',
                supportsSingleQuoteString: true,
                supportsAngleVerbatim: lang === 'csharp',
                supportsSqlDoubleSingleQuote: false,
                supportsRubyBeginEnd: false
            };
        case 'kotlin':
        case 'swift':
            return {
                linePrefixes: ['//'],
                blockPairs: [{ open: '/*', close: '*/', nested: true }],
                supportsBacktickString: false,
                supportsRegexLiteral: false,
                supportsTripleQuotes: true,
                supportsSingleQuoteString: true,
                supportsAngleVerbatim: false,
                supportsSqlDoubleSingleQuote: false,
                supportsRubyBeginEnd: false
            };
        case 'php':
            return {
                linePrefixes: ['//', '#'],
                blockPairs: [{ open: '/*', close: '*/' }],
                supportsBacktickString: true,
                supportsRegexLiteral: false,
                supportsTripleQuotes: false,
                supportsSingleQuoteString: true,
                supportsAngleVerbatim: false,
                supportsSqlDoubleSingleQuote: false,
                supportsRubyBeginEnd: false
            };
        case 'ruby':
            return {
                linePrefixes: ['#'],
                blockPairs: [],
                supportsBacktickString: true,
                supportsRegexLiteral: false,
                supportsTripleQuotes: false,
                supportsSingleQuoteString: true,
                supportsAngleVerbatim: false,
                supportsSqlDoubleSingleQuote: false,
                supportsRubyBeginEnd: true
            };
        case 'bash':
        case 'yaml':
        case 'toml':
            return {
                linePrefixes: ['#'],
                blockPairs: [],
                supportsBacktickString: lang === 'bash',
                supportsRegexLiteral: false,
                supportsTripleQuotes: lang === 'toml',
                supportsSingleQuoteString: true,
                supportsAngleVerbatim: false,
                supportsSqlDoubleSingleQuote: false,
                supportsRubyBeginEnd: false
            };
        case 'powershell':
            return {
                linePrefixes: ['#'],
                blockPairs: [{ open: '<#', close: '#>' }],
                supportsBacktickString: false,
                supportsRegexLiteral: false,
                supportsTripleQuotes: false,
                supportsSingleQuoteString: true,
                supportsAngleVerbatim: false,
                supportsSqlDoubleSingleQuote: false,
                supportsRubyBeginEnd: false
            };
        case 'sql':
            return {
                linePrefixes: ['--'],
                blockPairs: [{ open: '/*', close: '*/' }],
                supportsBacktickString: true,
                supportsRegexLiteral: false,
                supportsTripleQuotes: false,
                supportsSingleQuoteString: true,
                supportsAngleVerbatim: false,
                supportsSqlDoubleSingleQuote: true,
                supportsRubyBeginEnd: false
            };
        case 'lua':
            return {
                linePrefixes: ['--'],
                blockPairs: [{ open: '--[[', close: ']]' }],
                supportsBacktickString: false,
                supportsRegexLiteral: false,
                supportsTripleQuotes: false,
                supportsSingleQuoteString: true,
                supportsAngleVerbatim: false,
                supportsSqlDoubleSingleQuote: false,
                supportsRubyBeginEnd: false
            };
        case 'html':
            return {
                linePrefixes: [],
                blockPairs: [{ open: '<!--', close: '-->' }],
                supportsBacktickString: false,
                supportsRegexLiteral: false,
                supportsTripleQuotes: false,
                supportsSingleQuoteString: true,
                supportsAngleVerbatim: false,
                supportsSqlDoubleSingleQuote: false,
                supportsRubyBeginEnd: false
            };
        case 'css':
            return {
                linePrefixes: ['//'],
                blockPairs: [{ open: '/*', close: '*/' }],
                supportsBacktickString: false,
                supportsRegexLiteral: false,
                supportsTripleQuotes: false,
                supportsSingleQuoteString: true,
                supportsAngleVerbatim: false,
                supportsSqlDoubleSingleQuote: false,
                supportsRubyBeginEnd: false
            };
        case 'jsonc':
            return {
                linePrefixes: ['//'],
                blockPairs: [{ open: '/*', close: '*/' }],
                supportsBacktickString: false,
                supportsRegexLiteral: false,
                supportsTripleQuotes: false,
                supportsSingleQuoteString: false,
                supportsAngleVerbatim: false,
                supportsSqlDoubleSingleQuote: false,
                supportsRubyBeginEnd: false
            };
        case 'haskell':
            return {
                linePrefixes: ['--'],
                blockPairs: [{ open: '{-', close: '-}', nested: true }],
                supportsBacktickString: false,
                supportsRegexLiteral: false,
                supportsTripleQuotes: false,
                supportsSingleQuoteString: false,
                supportsAngleVerbatim: false,
                supportsSqlDoubleSingleQuote: false,
                supportsRubyBeginEnd: false
            };
    }
}

export function detectCodeLanguage(code: string): Exclude<CodeLanguageId, 'auto'> {
    const sample = code.slice(0, 4000);
    const trimmed = sample.trimStart();

    if (/^#!\s*\/.*(?:bash|sh|zsh)\b/m.test(sample)) return 'bash';
    if (/^#!\s*\/.*python/m.test(sample)) return 'python';
    if (/^<\?php/i.test(trimmed)) return 'php';
    if (/^(?:<!DOCTYPE|<html|<svg|<xml|<div|<section|<template)\b/i.test(trimmed)) return 'html';
    if (/^\s*\{[\s\S]*?"[^"]+"\s*:\s*/.test(trimmed) && (sample.includes('//') || sample.includes('/*'))) {
        return 'jsonc';
    }

    const scores: Record<Exclude<CodeLanguageId, 'auto'>, number> = {
        typescript: 0,
        javascript: 0,
        python: 0,
        rust: 0,
        go: 0,
        csharp: 0,
        java: 0,
        cpp: 0,
        kotlin: 0,
        swift: 0,
        php: 0,
        ruby: 0,
        bash: 0,
        powershell: 0,
        sql: 0,
        lua: 0,
        html: 0,
        css: 0,
        yaml: 0,
        toml: 0,
        jsonc: 0,
        haskell: 0
    };

    if (/\b(?:interface|type)\s+[A-Z]\w*|:\s*(?:string|number|boolean|unknown|Record<|Promise<)/.test(sample)) {
        scores.typescript += 6;
    }
    if (/\b(?:const|let|export|import)\b|=>|console\.\w+\(/.test(sample)) {
        scores.javascript += 3;
        scores.typescript += 3;
    }
    if (/\bdef\s+\w+\s*\(.*\)\s*(?:->|:)|\bfrom\s+\w+\s+import\b|elif\s+|__name__\s*==/.test(sample)) {
        scores.python += 7;
    }
    if (/\bfn\s+\w+\s*\(|\blet\s+mut\b|println!\(|impl\s+|#\[derive/.test(sample)) {
        scores.rust += 8;
    }
    if (/\bpackage\s+\w+\b|\bfunc\s+\w+\s*\(|:=|fmt\.\w+\(/.test(sample)) {
        scores.go += 7;
    }
    if (/\busing\s+System\b|\bnamespace\s+[\w.]+|\bpublic\s+(?:async\s+)?(?:Task|record|class)\b/.test(sample)) {
        scores.csharp += 7;
    }
    if (/\bpublic\s+static\s+void\s+main\b|System\.out\.println/.test(sample)) {
        scores.java += 8;
    }
    if (/^\s*#include\s*[<"]|\bstd::|\bint\s+main\s*\(/m.test(sample)) {
        scores.cpp += 8;
    }
    if (/\bfun\s+\w+\s*\(|\bval\s+\w+\b|\bdata\s+class\b/.test(sample)) {
        scores.kotlin += 6;
    }
    if (/\bguard\s+let\b|\bstruct\s+\w+\s*:\s*|\bfunc\s+\w+\([^)]*\)\s*->/.test(sample)) {
        scores.swift += 6;
    }
    if (/^\s*\$\w+\s*=|Get-CimInstance|Write-Host|<#[\s\S]*?#>/m.test(sample)) {
        scores.powershell += 8;
    }
    if (/\b(?:SELECT|INSERT\s+INTO|UPDATE|CREATE\s+TABLE|WHERE|GROUP\s+BY)\b/i.test(sample) && /--/.test(sample)) {
        scores.sql += 7;
    }
    if (/^\s*local\s+\w+\s*=|--\[\[|\bthen\b[\s\S]*\bend\b/m.test(sample)) {
        scores.lua += 6;
    }
    if (/@media|@layer|@import|:\s*[^;{}]+;\s*\n[\s\S]*\{/.test(sample) || /^\s*[.#][\w-]+\s*\{/m.test(sample)) {
        scores.css += 6;
    }
    if (/^\s*(?:FROM|RUN|WORKDIR|COPY|EXPOSE|CMD)\s+/m.test(sample) || /^\[[\w.-]+\]\s*$/m.test(sample)) {
        scores.toml += 5;
    }
    if (/^\s*[\w-]+:\s+[^\n]+$/m.test(sample) && !/[;{}]/.test(sample)) {
        scores.yaml += 5;
    }
    if (/^\s*(?:module\s+\w+|where\b|\w+\s*::\s*\w+\s*->)|\{-/.test(sample)) {
        scores.haskell += 6;
    }
    if (/^\s*(?:fi|esac|done)\b|\becho\s+/m.test(sample)) {
        scores.bash += 5;
    }
    if (/\bdef\s+\w+|\battr_accessor\b|=begin\b/.test(sample)) {
        scores.ruby += 5;
    }

    let best: Exclude<CodeLanguageId, 'auto'> = 'typescript';
    let maxScore = 0;
    (Object.keys(scores) as Array<Exclude<CodeLanguageId, 'auto'>>).forEach(lang => {
        if (scores[lang] > maxScore) {
            maxScore = scores[lang];
            best = lang;
        }
    });

    if (maxScore === 0) {
        if (/^\s*#/m.test(sample)) return 'python';
        if (/^\s*--/m.test(sample)) return 'sql';
        if (/<!--/.test(sample)) return 'html';
    }
    return best;
}

function classifyComment(raw: string, innerText: string, start: number, isLineComment: boolean): CommentKind {
    if (start === 0 && raw.startsWith('#!')) return 'directive';
    if (
        /^\/\*!/.test(raw) ||
        /SPDX-License-Identifier|@license|@preserve|Copyright\s+\(c\)|MIT License|Apache License/i.test(innerText)
    ) {
        return 'license';
    }
    if (
        /@ts-ignore|@ts-expect-error|@ts-nocheck|eslint-disable|eslint-enable|prettier-ignore|biome-ignore|stylelint-disable|noqa|type:\s*ignore|pylint:|pyright:|#pragma|\/\/go:|#\[allow|SuppressMessage|noinspection/i.test(
            innerText
        )
    ) {
        return 'directive';
    }
    if (/\b(?:TODO|FIXME|HACK|XXX|BUG|OPTIMIZE|REVIEW)\b/i.test(innerText)) {
        return 'todo';
    }
    if (
        raw.startsWith('/**') ||
        raw.startsWith('///') ||
        raw.startsWith('//!') ||
        raw.startsWith('/*!') ||
        raw.startsWith('"""') ||
        raw.startsWith("'''")
    ) {
        return 'doc';
    }
    return isLineComment ? 'line' : 'block';
}

function extractInnerFromBlock(
    raw: string,
    open: string,
    close: string
): { prefix: string; inner: string; suffix: string } {
    const effectiveOpen =
        open === '/*' && raw.startsWith('/**') ? '/**' : open === '/*' && raw.startsWith('/*!') ? '/*!' : open;
    const body = raw.slice(effectiveOpen.length, raw.length - close.length);
    if (open === '/*' && body.includes('\n')) {
        const cleanedLines = body.split('\n').map(l => l.replace(/^\s*\*\s?/, ''));
        return { prefix: effectiveOpen, inner: cleanedLines.join('\n').trim(), suffix: close };
    }
    return { prefix: effectiveOpen, inner: body.trim(), suffix: close };
}

function checkIsStandaloneLine(code: string, start: number, end: number): { indent: string; isStandalone: boolean } {
    const lineStart = code.lastIndexOf('\n', start - 1) + 1;
    const before = code.slice(lineStart, start);
    const nextNl = code.indexOf('\n', end);
    const lineEnd = nextNl === -1 ? code.length : nextNl;
    const after = code.slice(end, lineEnd);

    const indentMatch = /^([ \t]*)/.exec(before);
    const indent = indentMatch ? (indentMatch[1] as string) : '';
    const isStandalone = before.trim().length === 0 && after.trim().length === 0;
    return { indent, isStandalone };
}

export function extractComments(code: string, language: Exclude<CodeLanguageId, 'auto'>): CommentToken[] {
    const cfg = getLangConfig(language);
    const tokens: CommentToken[] = [];
    const len = code.length;

    let i = 0;
    let line = 1;
    let nextId = 1;
    let canStartRegex = true;

    const advanceChar = (): void => {
        if (code[i] === '\n') line += 1;
        i += 1;
    };

    const startsWithAt = (pos: number, needle: string): boolean => {
        return code.startsWith(needle, pos);
    };

    while (i < len) {
        const ch = code[i] as string;

        if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
            advanceChar();
            continue;
        }

        if (cfg.supportsRubyBeginEnd && (i === 0 || code[i - 1] === '\n') && startsWithAt(i, '=begin')) {
            const start = i;
            const startLine = line;
            const endIdx = code.indexOf('\n=end', i + 6);
            const afterEndNl = endIdx === -1 ? -1 : code.indexOf('\n', endIdx + 1);
            const closeEnd = endIdx === -1 ? len : afterEndNl === -1 ? len : afterEndNl;
            while (i < closeEnd) advanceChar();
            const raw = code.slice(start, i);
            const inner = raw
                .replace(/^=begin\s*/, '')
                .replace(/\s*=end\s*$/, '')
                .trim();
            tokens.push({
                id: nextId++,
                kind: classifyComment(raw, inner, start, false),
                raw,
                innerText: inner,
                prefix: '=begin\n',
                suffix: '\n=end',
                start,
                end: i,
                startLine,
                endLine: line,
                indent: '',
                isStandaloneLine: true
            });
            canStartRegex = true;
            continue;
        }

        const sortedBlocks = [...cfg.blockPairs].sort((a, b) => b.open.length - a.open.length);
        let matchedBlock: { open: string; close: string; nested?: boolean } | null = null;
        for (const bp of sortedBlocks) {
            if (startsWithAt(i, bp.open)) {
                matchedBlock = bp;
                break;
            }
        }
        if (matchedBlock) {
            const start = i;
            const startLine = line;
            let depth = 1;
            for (let k = 0; k < matchedBlock.open.length; k++) advanceChar();

            while (i < len && depth > 0) {
                if (matchedBlock.nested && startsWithAt(i, matchedBlock.open)) {
                    depth += 1;
                    for (let k = 0; k < matchedBlock.open.length; k++) advanceChar();
                } else if (startsWithAt(i, matchedBlock.close)) {
                    depth -= 1;
                    for (let k = 0; k < matchedBlock.close.length; k++) advanceChar();
                } else {
                    advanceChar();
                }
            }

            const raw = code.slice(start, i);
            const { prefix, inner, suffix } = extractInnerFromBlock(raw, matchedBlock.open, matchedBlock.close);
            const { indent, isStandalone } = checkIsStandaloneLine(code, start, i);
            tokens.push({
                id: nextId++,
                kind: classifyComment(raw, inner, start, false),
                raw,
                innerText: inner,
                prefix,
                suffix,
                start,
                end: i,
                startLine,
                endLine: line,
                indent,
                isStandaloneLine: isStandalone
            });
            continue;
        }

        let matchedLinePrefix: string | null = null;
        for (const lp of cfg.linePrefixes) {
            if (startsWithAt(i, lp)) {
                matchedLinePrefix = lp;
                break;
            }
        }
        if (matchedLinePrefix) {
            const start = i;
            const startLine = line;
            while (i < len && code[i] !== '\n') {
                i += 1;
            }
            const raw = code.slice(start, i);
            let fullPrefix = matchedLinePrefix;
            if (raw.startsWith('///')) fullPrefix = '///';
            else if (raw.startsWith('//!')) fullPrefix = '//!';
            else if (raw.startsWith('#!')) fullPrefix = '#!';
            const inner = raw.slice(fullPrefix.length).trim();
            const { indent, isStandalone } = checkIsStandaloneLine(code, start, i);

            tokens.push({
                id: nextId++,
                kind: classifyComment(raw, inner, start, true),
                raw,
                innerText: inner,
                prefix: fullPrefix + (raw.slice(fullPrefix.length).startsWith(' ') ? ' ' : ''),
                suffix: '',
                start,
                end: i,
                startLine,
                endLine: startLine,
                indent,
                isStandaloneLine: isStandalone
            });
            continue;
        }

        if (cfg.supportsTripleQuotes && (startsWithAt(i, '"""') || startsWithAt(i, "'''"))) {
            const quote3 = code.slice(i, i + 3);
            const start = i;
            const startLine = line;
            const lineStart = code.lastIndexOf('\n', start - 1) + 1;
            const beforeOnLine = code.slice(lineStart, start).trim();
            const isStandaloneDocstring = language === 'python' && beforeOnLine.length === 0;

            for (let k = 0; k < 3; k++) advanceChar();
            while (i < len) {
                if (code[i] === '\\') {
                    advanceChar();
                    if (i < len) advanceChar();
                    continue;
                }
                if (startsWithAt(i, quote3)) {
                    for (let k = 0; k < 3; k++) advanceChar();
                    break;
                }
                advanceChar();
            }

            if (isStandaloneDocstring) {
                const raw = code.slice(start, i);
                const inner = raw.slice(3, -3).trim();
                const { indent, isStandalone } = checkIsStandaloneLine(code, start, i);
                tokens.push({
                    id: nextId++,
                    kind: classifyComment(raw, inner, start, false),
                    raw,
                    innerText: inner,
                    prefix: quote3,
                    suffix: quote3,
                    start,
                    end: i,
                    startLine,
                    endLine: line,
                    indent,
                    isStandaloneLine: isStandalone
                });
            }
            canStartRegex = false;
            continue;
        }

        if (cfg.supportsAngleVerbatim && ch === '@' && code[i + 1] === '"') {
            advanceChar();
            advanceChar();
            while (i < len) {
                if (code[i] === '"' && code[i + 1] === '"') {
                    advanceChar();
                    advanceChar();
                    continue;
                }
                if (code[i] === '"') {
                    advanceChar();
                    break;
                }
                advanceChar();
            }
            canStartRegex = false;
            continue;
        }

        if (ch === '"') {
            advanceChar();
            while (i < len) {
                if (code[i] === '\\') {
                    advanceChar();
                    if (i < len) advanceChar();
                    continue;
                }
                if (code[i] === '"') {
                    advanceChar();
                    break;
                }
                if (code[i] === '\n' && language !== 'powershell' && language !== 'sql') {
                    break;
                }
                advanceChar();
            }
            canStartRegex = false;
            continue;
        }

        if (ch === "'" && cfg.supportsSingleQuoteString) {
            advanceChar();
            while (i < len) {
                if (cfg.supportsSqlDoubleSingleQuote && code[i] === "'" && code[i + 1] === "'") {
                    advanceChar();
                    advanceChar();
                    continue;
                }
                if (!cfg.supportsSqlDoubleSingleQuote && code[i] === '\\') {
                    advanceChar();
                    if (i < len) advanceChar();
                    continue;
                }
                if (code[i] === "'") {
                    advanceChar();
                    break;
                }
                if (code[i] === '\n' && language !== 'sql' && language !== 'php') {
                    break;
                }
                advanceChar();
            }
            canStartRegex = false;
            continue;
        }

        if (ch === "'" && language === 'rust') {
            if (code[i + 1] === '\\') {
                advanceChar();
                advanceChar();
                while (i < len && code[i] !== "'" && code[i] !== '\n') advanceChar();
                if (code[i] === "'") advanceChar();
            } else if (i + 2 < len && code[i + 2] === "'") {
                advanceChar();
                advanceChar();
                advanceChar();
            } else {
                advanceChar();
            }
            canStartRegex = false;
            continue;
        }

        if (ch === '`' && cfg.supportsBacktickString) {
            advanceChar();
            while (i < len) {
                if (code[i] === '\\' && language !== 'go') {
                    advanceChar();
                    if (i < len) advanceChar();
                    continue;
                }
                if (code[i] === '`') {
                    advanceChar();
                    break;
                }
                advanceChar();
            }
            canStartRegex = false;
            continue;
        }

        if (ch === '/' && cfg.supportsRegexLiteral && canStartRegex && code[i + 1] !== '/' && code[i + 1] !== '*') {
            advanceChar();
            let inCharClass = false;
            while (i < len && code[i] !== '\n') {
                if (code[i] === '\\') {
                    advanceChar();
                    if (i < len && code[i] !== '\n') advanceChar();
                    continue;
                }
                if (code[i] === '[') {
                    inCharClass = true;
                } else if (code[i] === ']') {
                    inCharClass = false;
                } else if (code[i] === '/' && !inCharClass) {
                    advanceChar();
                    while (i < len && /[a-z]/i.test(code[i] as string)) advanceChar();
                    break;
                }
                advanceChar();
            }
            canStartRegex = false;
            continue;
        }

        if (/[a-zA-Z0-9_$]/.test(ch)) {
            const wordStart = i;
            while (i < len && /[a-zA-Z0-9_$]/.test(code[i] as string)) advanceChar();
            const word = code.slice(wordStart, i);
            canStartRegex =
                word === 'return' ||
                word === 'throw' ||
                word === 'case' ||
                word === 'typeof' ||
                word === 'void' ||
                word === 'delete' ||
                word === 'await' ||
                word === 'yield' ||
                word === 'in' ||
                word === 'of';
            continue;
        }

        canStartRegex = '=(,[{:;!&|?+-*%~^<>'.includes(ch);
        advanceChar();
    }

    return tokens;
}

export function shouldKeepToken(token: CommentToken, options: StripOptions): boolean {
    if (token.start === 0 && token.raw.startsWith('#!')) return options.keepShebang;
    if (options.keepLicenses && token.kind === 'license') return true;
    if (options.keepDirectives && token.kind === 'directive') return true;
    if (options.keepDocs && token.kind === 'doc') return true;
    if (options.keepTodos && token.kind === 'todo') return true;
    return false;
}

export function stripComments(
    code: string,
    language: Exclude<CodeLanguageId, 'auto'>,
    options: StripOptions
): StripResult {
    const tokens = extractComments(code, language);
    if (tokens.length === 0) {
        const lineCount = code.length === 0 ? 0 : code.split('\n').length;
        return {
            output: code,
            tokens,
            removedCount: 0,
            keptCount: 0,
            linesBefore: lineCount,
            linesAfter: lineCount,
            charsBefore: code.length,
            charsAfter: code.length
        };
    }

    let out = '';
    let cursor = 0;
    let removedCount = 0;
    let keptCount = 0;

    for (const tok of tokens) {
        out += code.slice(cursor, tok.start);
        if (shouldKeepToken(tok, options)) {
            out += tok.raw;
            keptCount += 1;
            cursor = tok.end;
        } else {
            removedCount += 1;
            const beforeInOut = out.slice(out.lastIndexOf('\n') + 1);
            const nextNl = code.indexOf('\n', tok.end);
            const afterInCode = nextNl === -1 ? code.slice(tok.end) : code.slice(tok.end, nextNl);

            if (beforeInOut.trim() === '' && afterInCode.trim() === '') {
                out = out.slice(0, out.length - beforeInOut.length);
                cursor = nextNl === -1 ? code.length : nextNl + 1;
            } else {
                if (options.trimTrailingWhitespace) {
                    out = out.replace(/[ \t]+$/, '');
                }
                cursor = tok.end;
            }
        }
    }

    out += code.slice(cursor);

    if (options.trimTrailingWhitespace) {
        out = out
            .split('\n')
            .map(l => l.replace(/[ \t]+$/, ''))
            .join('\n');
    }

    if (options.collapseBlankLines) {
        out = out
            .replace(/\n{3,}/g, '\n\n')
            .replace(/^\n+/, '')
            .replace(/\n+$/, '\n');
        if (code.trim().length === 0 || out === '\n') out = '';
    }

    return {
        output: out,
        tokens,
        removedCount,
        keptCount,
        linesBefore: code.split('\n').length,
        linesAfter: out.length === 0 ? 0 : out.split('\n').length,
        charsBefore: code.length,
        charsAfter: out.length
    };
}

export function spliceTranslatedComments(
    code: string,
    tokens: CommentToken[],
    translatedByTokenId: Map<number, string>
): string {
    if (tokens.length === 0) return code;
    let out = '';
    let cursor = 0;

    for (const tok of tokens) {
        out += code.slice(cursor, tok.start);
        const translated = translatedByTokenId.get(tok.id);
        if (translated === undefined) {
            out += tok.raw;
        } else if (tok.prefix === '/*' || tok.prefix === '/**' || tok.prefix === '/*!' || tok.prefix === '<!--') {
            if (translated.includes('\n') && tok.prefix.startsWith('/*')) {
                const lines = translated.split('\n').map(l => `${tok.indent} * ${l.trim()}`);
                out += `${tok.prefix}\n${lines.join('\n')}\n${tok.indent} ${tok.suffix}`;
            } else {
                out += `${tok.prefix} ${translated.trim()} ${tok.suffix}`;
            }
        } else if (tok.prefix === '"""' || tok.prefix === "'''") {
            if (translated.includes('\n')) {
                const lines = translated.split('\n').map(l => `${tok.indent}${l}`);
                out += `${tok.prefix}\n${lines.join('\n')}\n${tok.indent}${tok.suffix}`;
            } else {
                out += `${tok.prefix}${translated.trim()}${tok.suffix}`;
            }
        } else {
            const singleLine = translated.replace(/\r?\n+/g, ' ').trim();
            out += `${tok.prefix}${singleLine}${tok.suffix}`;
        }
        cursor = tok.end;
    }

    out += code.slice(cursor);
    return out;
}

export function computeLineDiff(before: string, after: string): DiffLine[] {
    const a = before.split('\n');
    const b = after.split('\n');
    const m = a.length;
    const n = b.length;

    let prefix = 0;
    while (prefix < m && prefix < n && a[prefix] === b[prefix]) {
        prefix += 1;
    }
    let suffix = 0;
    while (suffix < m - prefix && suffix < n - prefix && a[m - 1 - suffix] === b[n - 1 - suffix]) {
        suffix += 1;
    }

    const result: DiffLine[] = [];
    for (let p = 0; p < prefix; p++) {
        result.push({ type: 'equal', oldLineNum: p + 1, newLineNum: p + 1, text: a[p] as string });
    }

    const midA = a.slice(prefix, m - suffix);
    const midB = b.slice(prefix, n - suffix);
    const mm = midA.length;
    const nn = midB.length;

    if (mm * nn <= 250_000) {
        const dp = Array.from({ length: mm + 1 }, () => new Uint32Array(nn + 1));
        for (let i = mm - 1; i >= 0; i--) {
            for (let j = nn - 1; j >= 0; j--) {
                if (midA[i] === midB[j]) {
                    (dp[i] as Uint32Array<ArrayBuffer>)[j] =
                        ((dp[i + 1] as Uint32Array<ArrayBuffer>)[j + 1] as number) + 1;
                } else {
                    (dp[i] as Uint32Array<ArrayBuffer>)[j] = Math.max(
                        (dp[i + 1] as Uint32Array<ArrayBuffer>)[j] as number,
                        (dp[i] as Uint32Array<ArrayBuffer>)[j + 1] as number
                    );
                }
            }
        }

        let i = 0;
        let j = 0;
        while (i < mm && j < nn) {
            if (midA[i] === midB[j]) {
                result.push({
                    type: 'equal',
                    oldLineNum: prefix + i + 1,
                    newLineNum: prefix + j + 1,
                    text: midA[i] as string
                });
                i += 1;
                j += 1;
            } else if (
                ((dp[i + 1] as Uint32Array<ArrayBuffer>)[j] as number) >=
                ((dp[i] as Uint32Array<ArrayBuffer>)[j + 1] as number)
            ) {
                result.push({ type: 'del', oldLineNum: prefix + i + 1, newLineNum: null, text: midA[i] as string });
                i += 1;
            } else {
                result.push({ type: 'add', oldLineNum: null, newLineNum: prefix + j + 1, text: midB[j] as string });
                j += 1;
            }
        }
        while (i < mm) {
            result.push({ type: 'del', oldLineNum: prefix + i + 1, newLineNum: null, text: midA[i] as string });
            i += 1;
        }
        while (j < nn) {
            result.push({ type: 'add', oldLineNum: null, newLineNum: prefix + j + 1, text: midB[j] as string });
            j += 1;
        }
    } else {
        for (let i = 0; i < mm; i++) {
            result.push({ type: 'del', oldLineNum: prefix + i + 1, newLineNum: null, text: midA[i] as string });
        }
        for (let j = 0; j < nn; j++) {
            result.push({ type: 'add', oldLineNum: null, newLineNum: prefix + j + 1, text: midB[j] as string });
        }
    }

    for (let s = 0; s < suffix; s++) {
        const oldIdx = m - suffix + s;
        const newIdx = n - suffix + s;
        result.push({ type: 'equal', oldLineNum: oldIdx + 1, newLineNum: newIdx + 1, text: a[oldIdx] as string });
    }

    return result;
}
