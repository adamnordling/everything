import { escapeHtml as esc } from '../../../core/dom';
import { svgCompare, svgGrid4, svgPipeline, svgTriad, wrapSvg, type Diagram } from './shared';

function gitSoftReset(diagram: Diagram): string {
    const label =
        diagram === 'git-soft-reset'
            ? 'HEAD~1 (Keeps files staged)'
            : diagram === 'git-reflog'
              ? 'Recovery Log of all HEAD moves'
              : diagram === 'git-revert'
                ? 'C1 -> C2 -> [!C2 Safe Undo]'
                : diagram === 'git-cherry'
                  ? 'Pick [C4] -> Apply onto main'
                  : "Linear History: C1 -> C2 -> C3'";
    return wrapSvg(
        `
        <line x1="36" y1="38" x2="284" y2="38" stroke="var(--border-bold)" stroke-width="2.5"/>
        <circle cx="56" cy="38" r="9" fill="var(--bg-surface)" stroke="var(--text-muted)" stroke-width="2"/>
        <circle cx="136" cy="38" r="9" fill="var(--bg-surface)" stroke="var(--accent-brand)" stroke-width="2"/>
        <circle class="cf-svg-pulse-box" cx="216" cy="38" r="9" fill="var(--accent-mint)" opacity="0.25" stroke="var(--accent-mint)" stroke-width="2"/>
        <text x="160" y="70" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--text-primary)">${esc(label)}</text>
    `,
        label
    );
}

export const devopsCloudDiagrams = {
    'git-objects': (): string =>
        svgGrid4(
            [
                { title: 'Blob', sub: 'Raw file bytes', color: 'var(--accent-sky)' },
                { title: 'Tree', sub: 'Dir map -> Blobs', color: 'var(--accent-brand)' },
                { title: 'Commit', sub: 'Tree + Parent + Msg', color: 'var(--accent-mint)' },
                { title: 'Branch/HEAD', sub: '41-byte hash pointer', color: 'var(--accent-amber)' }
            ],
            'Git internal object model'
        ),
    'git-reset-modes': (): string =>
        svgTriad(
            [
                { title: '--soft', sub: 'Keeps STAGED', color: 'var(--accent-mint)' },
                { title: '--mixed', sub: 'Keeps WORKING', color: 'var(--accent-amber)' },
                { title: '--hard', sub: 'DISCARDS edits', color: 'var(--accent-rose)' }
            ],
            'Git reset modes'
        ),
    'git-bisect': (): string =>
        svgPipeline(
            [
                { title: 'Good', sub: 'Old hash', color: 'var(--accent-mint)' },
                { title: 'Midpoint', sub: 'O(log N) test', color: 'var(--accent-brand)' },
                { title: 'Bad', sub: 'Culprit found', color: 'var(--accent-rose)' }
            ],
            'Git bisect binary search'
        ),
    'git-soft-reset': gitSoftReset,
    'git-reflog': gitSoftReset,
    'git-revert': gitSoftReset,
    'git-cherry': gitSoftReset,
    'git-rebase': gitSoftReset,
    'container-ns-cgroups': (): string =>
        svgTriad(
            [
                { title: 'Namespaces', sub: 'PID / Net / Mount', color: 'var(--accent-brand)' },
                { title: 'cgroups', sub: 'Cap CPU & RAM', color: 'var(--accent-mint)' },
                { title: 'OverlayFS', sub: 'Layered CoW disk', color: 'var(--accent-sky)' }
            ],
            'Linux container primitives'
        ),
    multistage: (): string =>
        svgCompare(
            'STAGE 1: BUILDER',
            'SDK + Source (~900MB)',
            'Compiles artifact',
            'STAGE 2: RUNTIME',
            'Binary only (~22MB)',
            'No compiler/shell',
            'var(--accent-amber)',
            'var(--accent-mint)'
        ),
    'cmd-entry': (): string =>
        svgCompare(
            'ENTRYPOINT',
            'Fixed executable',
            'Exec form ["app"]',
            'CMD',
            'Default args',
            'PID 1 gets SIGTERM',
            'var(--accent-brand)',
            'var(--accent-mint)'
        ),
    'wslc-run': (): string =>
        svgPipeline(
            [
                { title: 'Windows', sub: 'wslc.exe', color: 'var(--accent-brand)' },
                { title: 'VirtioFS', sub: 'Zero Desktop', color: 'var(--accent-sky)' },
                { title: 'OCI App', sub: 'Native WSL', color: 'var(--accent-mint)' }
            ],
            'WSLC Windows container flow'
        ),
    'wslc-mount': (): string =>
        svgCompare(
            'PATH SYNTAX',
            '-v C:/src:/app',
            'Forward slashes!',
            'MEMORY UNIT',
            '-m 512M',
            'Uppercase M / G',
            'var(--accent-brand)',
            'var(--accent-mint)'
        ),
    'deploy-blue-canary': (): string =>
        svgTriad(
            [
                { title: 'Blue-Green', sub: 'Instant LB flip', color: 'var(--accent-sky)' },
                { title: 'Canary', sub: '1%->5%->100%', color: 'var(--accent-mint)' },
                { title: 'DB Migrate', sub: 'Expand->Contract', color: 'var(--accent-amber)' }
            ],
            'Zero-downtime deployment patterns'
        ),
    'iac-state-drift': (): string =>
        svgCompare(
            'DESIRED (Git)',
            'terraform.tfstate',
            'CI-only applies',
            'LIVE DRIFT!',
            'Manual console edit',
            'Causes silent overwrites',
            'var(--accent-mint)',
            'var(--accent-rose)'
        )
} satisfies Partial<Record<Diagram, (kind: Diagram) => string>>;
