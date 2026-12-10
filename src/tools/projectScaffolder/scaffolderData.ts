import type { GeneratedFile, ScaffolderState } from './types';
import { generateWebFiles } from './generators/web';
import { generateBackendFiles } from './generators/backend';
import { generatePythonFiles } from './generators/python';
import { generateSystemsFiles } from './generators/systems';
import { generateDevOpsFiles } from './generators/devops';
import { generateClaudeFiles } from './generators/claude';
import { generateJsFiles, jsPm } from './generators/js';

export * from './types';
export * from './registry';

export function generateProjectFiles(state: ScaffolderState): GeneratedFile[] {
    const files: GeneratedFile[] = [];

    // 1. Web, UI, Extension & Tauri Layer
    files.push(...generateWebFiles(state));

    // 2. Backend, API & Data Layer
    files.push(...generateBackendFiles(state));

    // 3. Python Layer
    files.push(...generatePythonFiles(state));

    // 4. Systems Layer (Rust / Go)
    files.push(...generateSystemsFiles(state));

    // 5. JavaScript / TypeScript (package.json, tsconfig, linter, bundler, tests)
    files.push(...generateJsFiles(state));

    // 6. Claude Code (.claude/CLAUDE.md + settings.json)
    if (state.includeClaude) files.push(...generateClaudeFiles(state));

    // 7. DevOps, Docker, Git, CI and README (last: the README describes every file above)
    files.push(...generateDevOpsFiles(state, files));

    return files;
}

/** Returns the remote only if it looks like a plain https or ssh git URL, since it is written into a shell script. */
export function gitRemoteUrl(state: ScaffolderState): string {
    return /^(https:\/\/|git@|ssh:\/\/git@)[\w.@:/~-]+$/.test(state.gitRemote) ? state.gitRemote : '';
}

/** One install step per toolchain in the project, so multi-language setups are fully installed. */
function installCommands(state: ScaffolderState): string[] {
    const cmds: string[] = [];
    if (state.languages.includes('typescript') || state.languages.includes('javascript')) {
        cmds.push(`${jsPm(state)} install`);
    }
    if (state.languages.includes('python')) cmds.push('uv sync');
    if (state.languages.includes('go')) cmds.push('go mod tidy');
    if (state.languages.includes('rust')) cmds.push('cargo check');
    return cmds;
}

export function generateBootstrapScript(state: ScaffolderState, platform: 'bash' | 'powershell'): string {
    const files = generateProjectFiles(state);
    const remote = gitRemoteUrl(state);
    if (platform === 'powershell') {
        const lines: string[] = [
            `# Windows PowerShell Automated Project Bootstrapper`,
            `# Project: ${state.projectName} (${state.archetype})`,
            `$ErrorActionPreference = "Stop"`,
            `Write-Host "Scaffolding ${state.projectName}..." -ForegroundColor Cyan`,
            `New-Item -ItemType Directory -Force -Path "${state.projectName}" | Out-Null`,
            `Set-Location "${state.projectName}"`,
            `git init -b main | Out-Null`
        ];
        if (remote) lines.push(`git remote add origin '${remote}'`);

        files.forEach(f => {
            const dir = f.path.includes('/') ? f.path.substring(0, f.path.lastIndexOf('/')) : '';
            if (dir) {
                lines.push(`New-Item -ItemType Directory -Force -Path "${dir}" | Out-Null`);
            }
            const escaped = f.content.replace(/`/g, '``').replace(/\$/g, '`$');
            lines.push(`@"
${escaped}
"@ | Out-File -FilePath "${f.path}" -Encoding utf8`);
        });

        lines.push(`Write-Host "Installing dependencies..." -ForegroundColor Green`);
        lines.push(...installCommands(state));
        lines.push(`Write-Host "Scaffolding completed in $PWD" -ForegroundColor Green`);
        return lines.join('\n');
    }

    // Bash / Zsh
    const lines: string[] = [
        `#!/usr/bin/env bash`,
        `# Automated Project Bootstrapper`,
        `# Project: ${state.projectName} (${state.archetype})`,
        `set -euo pipefail`,
        ``,
        `echo "Scaffolding ${state.projectName}..."`,
        `mkdir -p "${state.projectName}"`,
        `cd "${state.projectName}"`,
        `git init -b main`
    ];
    if (remote) lines.push(`git remote add origin '${remote}'`);

    files.forEach(f => {
        const dir = f.path.includes('/') ? f.path.substring(0, f.path.lastIndexOf('/')) : '';
        if (dir) {
            lines.push(`mkdir -p "${dir}"`);
        }
        lines.push(`cat << 'EOF' > "${f.path}"`);
        lines.push(f.content);
        lines.push(`EOF`);
    });

    lines.push(``);
    lines.push(`echo "Installing dependencies..."`);
    lines.push(...installCommands(state));
    lines.push(`echo "Project files created successfully in $(pwd)"`);
    return lines.join('\n');
}
