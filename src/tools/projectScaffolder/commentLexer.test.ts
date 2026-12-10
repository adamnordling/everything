import { describe, expect, it } from 'vitest';
import { stripComments, type StripOptions } from './commentLexer';

const options: StripOptions = {
    keepLicenses: false,
    keepDirectives: false,
    keepDocs: false,
    keepTodos: false,
    keepShebang: true,
    collapseBlankLines: false,
    trimTrailingWhitespace: true
};

const strip = (code: string): string => stripComments(code, 'typescript', options).output;

describe('comment cleaner', () => {
    it('removes whole-line, trailing and block comments', () => {
        expect(strip('// header\nconst a = 1;\n')).toBe('const a = 1;\n');
        expect(strip('const a = 1; // note\n')).toBe('const a = 1;\n');
        expect(strip('/* one\n   two */\nconst a = 1;\n')).toBe('const a = 1;\n');
    });

    it('leaves comment-like text inside strings alone', () => {
        const code = 'const url = "https://example.com/*x*/";\n';
        expect(strip(code)).toBe(code);
    });

    it('keeps the shebang line', () => {
        expect(strip('#!/usr/bin/env node\nrun(); // go\n')).toBe('#!/usr/bin/env node\nrun();\n');
    });
});
