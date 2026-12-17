import type { ModuleCallbacks } from '../../types';
import { getTypeRacerGuideHtml } from './typeRacerGuide';
import { escapeHtml } from '../../../../core/dom';

type RaceMode = 'english' | 'code' | 'cli' | 'punctuation';

interface StageOutcome {
    mode: RaceMode;
    netWpm: number;
    rawWpm: number;
    accPct: number;
    isNewPb: boolean;
}

const GAUNTLET_ORDER: readonly RaceMode[] = ['english', 'code', 'cli', 'punctuation'];

const MODE_LABELS: Record<RaceMode, string> = {
    english: 'English',
    code: 'Code Syntax',
    cli: 'Terminal CLI',
    punctuation: 'Punctuation & #'
};

const MODE_SHORT: Record<RaceMode, string> = {
    english: 'Eng',
    code: 'Code',
    cli: 'CLI',
    punctuation: 'Punct'
};

const ENGLISH_WORDS = [
    'about',
    'above',
    'access',
    'account',
    'action',
    'active',
    'actual',
    'adapt',
    'after',
    'again',
    'agent',
    'ahead',
    'alert',
    'align',
    'allow',
    'almost',
    'alone',
    'along',
    'always',
    'among',
    'amount',
    'anchor',
    'answer',
    'apply',
    'around',
    'array',
    'assign',
    'async',
    'atomic',
    'attack',
    'audit',
    'author',
    'await',
    'backup',
    'balance',
    'batch',
    'before',
    'begin',
    'below',
    'better',
    'between',
    'binary',
    'block',
    'board',
    'bound',
    'branch',
    'break',
    'bridge',
    'brief',
    'bring',
    'broad',
    'broken',
    'browser',
    'buffer',
    'build',
    'bundle',
    'button',
    'cache',
    'caller',
    'cancel',
    'carry',
    'center',
    'chain',
    'change',
    'charge',
    'check',
    'choose',
    'cipher',
    'claim',
    'class',
    'clean',
    'clear',
    'click',
    'client',
    'clock',
    'clone',
    'close',
    'cloud',
    'cluster',
    'coding',
    'column',
    'commit',
    'common',
    'compile',
    'config',
    'connect',
    'console',
    'control',
    'cookie',
    'copy',
    'core',
    'count',
    'course',
    'cover',
    'create',
    'credit',
    'cross',
    'crypto',
    'cursor',
    'curve',
    'custom',
    'cycle',
    'daily',
    'damage',
    'danger',
    'data',
    'debug',
    'decode',
    'default',
    'define',
    'delay',
    'delete',
    'deliver',
    'demand',
    'deploy',
    'depth',
    'design',
    'detail',
    'detect',
    'device',
    'direct',
    'docker',
    'domain',
    'double',
    'draft',
    'drain',
    'driver',
    'early',
    'earth',
    'editor',
    'effect',
    'either',
    'embed',
    'empty',
    'enable',
    'encode',
    'encrypt',
    'engine',
    'enough',
    'ensure',
    'enter',
    'entity',
    'entry',
    'equal',
    'error',
    'escape',
    'event',
    'every',
    'exact',
    'exist',
    'expand',
    'expect',
    'export',
    'extend',
    'extra',
    'factor',
    'failed',
    'false',
    'faster',
    'fault',
    'fetch',
    'field',
    'filter',
    'final',
    'first',
    'fixed',
    'flash',
    'float',
    'focus',
    'folder',
    'follow',
    'force',
    'format',
    'forward',
    'found',
    'frame',
    'fresh',
    'front',
    'future',
    'gateway',
    'global',
    'graph',
    'great',
    'green',
    'group',
    'growth',
    'guard',
    'guess',
    'guide',
    'handle',
    'header',
    'health',
    'heavy',
    'helper',
    'hidden',
    'higher',
    'history',
    'hotkey',
    'house',
    'human',
    'ignore',
    'image',
    'import',
    'index',
    'inline',
    'inner',
    'input',
    'insert',
    'inside',
    'install',
    'intent',
    'issue',
    'items',
    'kernel',
    'keyboard',
    'label',
    'large',
    'later',
    'layer',
    'layout',
    'learn',
    'least',
    'leave',
    'length',
    'level',
    'light',
    'limit',
    'linear',
    'links',
    'linux',
    'listen',
    'local',
    'locked',
    'logic',
    'longer',
    'lookup',
    'machine',
    'macro',
    'magic',
    'major',
    'maker',
    'manage',
    'manual',
    'match',
    'matrix',
    'matter',
    'maybe',
    'memory',
    'merge',
    'method',
    'metric',
    'middle',
    'might',
    'minor',
    'minute',
    'mirror',
    'mobile',
    'model',
    'modern',
    'module',
    'moment',
    'money',
    'monitor',
    'month',
    'mouse',
    'moving',
    'native',
    'nearly',
    'nested',
    'network',
    'never',
    'newest',
    'night',
    'nodes',
    'normal',
    'notice',
    'number',
    'object',
    'offset',
    'often',
    'online',
    'option',
    'order',
    'other',
    'output',
    'packet',
    'panel',
    'paper',
    'parent',
    'parse',
    'parts',
    'patch',
    'pattern',
    'pause',
    'people',
    'period',
    'permit',
    'phase',
    'phone',
    'place',
    'plain',
    'plane',
    'plant',
    'player',
    'point',
    'policy',
    'portal',
    'ports',
    'power',
    'prefix',
    'press',
    'pretty',
    'price',
    'prime',
    'print',
    'prior',
    'private',
    'probe',
    'problem',
    'process',
    'profile',
    'program',
    'project',
    'prompt',
    'proof',
    'protect',
    'prove',
    'proxy',
    'public',
    'query',
    'queue',
    'quick',
    'quiet',
    'quite',
    'quota',
    'quote',
    'random',
    'range',
    'rapid',
    'ratio',
    'reach',
    'react',
    'reader',
    'ready',
    'record',
    'reduce',
    'refer',
    'refresh',
    'region',
    'relay',
    'release',
    'reload',
    'remote',
    'remove',
    'render',
    'repair',
    'repeat',
    'replay',
    'report',
    'reset',
    'resize',
    'resolve',
    'result',
    'return',
    'review',
    'right',
    'robust',
    'route',
    'router',
    'runner',
    'runtime',
    'safety',
    'sample',
    'sandbox',
    'scale',
    'scanner',
    'schema',
    'scope',
    'score',
    'screen',
    'script',
    'scroll',
    'search',
    'second',
    'secret',
    'sector',
    'secure',
    'select',
    'sender',
    'sense',
    'server',
    'session',
    'setup',
    'share',
    'sharp',
    'sheet',
    'shell',
    'shield',
    'shift',
    'short',
    'should',
    'shown',
    'signal',
    'signed',
    'simple',
    'since',
    'single',
    'sketch',
    'skill',
    'sleep',
    'slice',
    'slide',
    'slowly',
    'small',
    'smart',
    'smooth',
    'socket',
    'solid',
    'solve',
    'sorted',
    'sound',
    'source',
    'space',
    'spare',
    'speak',
    'speed',
    'spend',
    'split',
    'stack',
    'stage',
    'stand',
    'start',
    'state',
    'static',
    'status',
    'steady',
    'still',
    'stock',
    'store',
    'story',
    'stream',
    'street',
    'strict',
    'string',
    'strong',
    'struct',
    'study',
    'style',
    'submit',
    'subnet',
    'super',
    'supply',
    'switch',
    'symbol',
    'syntax',
    'system',
    'table',
    'taken',
    'target',
    'tasks',
    'teach',
    'terms',
    'thank',
    'their',
    'theme',
    'there',
    'these',
    'thick',
    'thing',
    'think',
    'third',
    'those',
    'thread',
    'three',
    'through',
    'throw',
    'tight',
    'timer',
    'title',
    'today',
    'token',
    'tools',
    'topic',
    'total',
    'touch',
    'trace',
    'track',
    'trade',
    'train',
    'treat',
    'trend',
    'trial',
    'tried',
    'trigger',
    'truck',
    'truly',
    'trust',
    'truth',
    'tunnel',
    'twice',
    'typing',
    'under',
    'union',
    'unique',
    'unity',
    'until',
    'update',
    'upload',
    'upper',
    'usage',
    'users',
    'using',
    'usual',
    'valid',
    'value',
    'vector',
    'verify',
    'video',
    'views',
    'virtual',
    'visit',
    'visual',
    'vital',
    'voice',
    'watch',
    'water',
    'where',
    'which',
    'while',
    'white',
    'whole',
    'whose',
    'window',
    'worker',
    'world',
    'worry',
    'worth',
    'would',
    'write',
    'wrong',
    'wrote',
    'yield',
    'young'
];

const CODE_SNIPPETS = [
    'const res = await fetch(url, { cache: "no-store" });',
    'if (item !== null && item.length > 0) return true;',
    'export function mapKeys<T>(rows: T[]): Record<string, T> {}',
    'const [count, setCount] = useState<number>(0);',
    'try { JSON.parse(raw); } catch (err) { console.error(err); }',
    'arr.filter(x => x > 10).map(x => x * 2).reduce((a, b) => a + b, 0);',
    'SELECT id, email FROM users WHERE active = true ORDER BY created_at DESC LIMIT 20;',
    'def safe_lookup(data: dict[str, int], key: str) -> int | None:',
    'match result { Ok(val) => println!("{val}"), Err(e) => return Err(e) }',
    'type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };',
    'for (let i = 0; i < items.length; i++) { map.set(items[i].id, i); }',
    'const hashed = await crypto.subtle.digest("SHA-256", encodedBytes);',
    'const isValid = timingSafeEqual(Buffer.from(sig), Buffer.from(expected));',
    'CREATE INDEX CONCURRENTLY idx_orders_user_created ON orders (user_id, created_at);',
    'const windowMax = Math.max(best, right - left + 1);'
];

const CLI_SNIPPETS = [
    'git rebase -i HEAD~3 && git push --force-with-lease',
    'chmod 755 deploy.sh && chmod 600 ~/.ssh/id_ed25519',
    'ss -tulnp | grep -E ":(3000|5432|8080)"',
    "curl -sI https://api.example.com/v1/health | awk '{print $2}'",
    'find . -type f -name "*.ts" ! -path "*/node_modules/*" | sort',
    'tar -czvf dist-backup.tar.gz ./dist && sha256sum *.tar.gz',
    'docker build -t app:prod . && docker run --rm -p 8080:80 app:prod',
    'docker compose up -d --build && docker compose logs -f --tail=50 api',
    'docker run -d --name pg -e POSTGRES_PASSWORD=dev -p 5432:5432 postgres:17',
    'wslc build -t app:dev . && wslc run -d --rm -p 8080:80 -m 512M app:dev',
    'ssh -L 8080:localhost:80 user@10.0.14.22 -i ~/.ssh/prod_key',
    'systemctl status nginx && journalctl -u nginx -n 50 --no-pager',
    'rg -n "TODO|FIXME" src/ --glob "*.{ts,tsx,css}"',
    'npx repomix --include "**/*.{ts,css,html}" -o repomix-code.xml --copy',
    'git reset --soft HEAD~1 && git reflog -n 10'
];

const PUNCT_SENTENCES = [
    'Press Ctrl+R to reverse-search Bash history, or Ctrl+W to delete the last word.',
    'Press Ctrl+Shift+T to reopen a closed tab, and Ctrl+L to jump to the URL bar.',
    'In Vim, type ci" to change inside quotes, or "+y to yank to the OS clipboard.',
    'Use Win+Shift+S for region screenshots, and Win+V to open Clipboard History.',
    'Run devmgmt.msc for Device Manager, appwiz.cpl to uninstall, and ncpa.cpl for DNS.',
    'Wait - did p99 latency drop from 240ms to 18ms after adding a covering index?',
    'TCP uses a 3-way handshake (SYN, SYN-ACK, ACK), while HTTP/3 runs QUIC over UDP.',
    'TLS 1.3 finishes in 1-RTT using ephemeral ECDHE for Perfect Forward Secrecy.',
    'Hash passwords with Argon2id or bcrypt; never use plain SHA-256 or AES-ECB.',
    'OAuth 2.0 + PKCE stops code theft on public clients without storing client secrets.',
    'SSRF targets 169.254.169.254 for cloud IAM keys; block private CIDRs after DNS.',
    'Always use parameterized SQL queries to keep user bytes out of the query AST.',
    'Never compare HMACs with ==; use timingSafeEqual() to block byte timing leaks.',
    'Offset pagination (?page=500) scans 10,000 rows; cursor pagination stays O(log n).',
    'Docker isolates processes with Linux namespaces, cgroups limits, and OverlayFS.',
    'Multi-stage Dockerfiles cut image size by 80%+ by copying only built binaries.',
    'Consistent hashing maps nodes onto a ring so scaling only moves ~1/N of keys.',
    'CPU L1/L2 caches fetch 64-byte cache lines; contiguous arrays beat linked lists.'
];

const TIMED_SEC = 30;

function normalizeMobileInput(raw: string): string {
    return raw.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");
}

function buildEnglishChunk(count: number, recentExclude: string[] = []): string {
    const picked: string[] = [];
    const recent = [...recentExclude];

    for (let i = 0; i < count; i++) {
        let word = ENGLISH_WORDS[Math.floor(Math.random() * ENGLISH_WORDS.length)] as string;
        let tries = 0;
        while (recent.includes(word) && tries < 16) {
            word = ENGLISH_WORDS[Math.floor(Math.random() * ENGLISH_WORDS.length)] as string;
            tries += 1;
        }
        picked.push(word);
        recent.push(word);
        if (recent.length > 8) recent.shift();
    }

    return picked.join(' ');
}

function buildShuffledSnippets(bank: readonly string[], count: number, avoidTail?: string): string {
    const pool = [...bank].sort(() => Math.random() - 0.5);
    if (avoidTail && pool.length > 1 && avoidTail.endsWith(pool[0] as string)) {
        const first = pool.shift();
        if (first) pool.push(first);
    }
    return pool.slice(0, count).join(' ');
}

function buildPromptText(mode: RaceMode, existingTail = ''): string {
    if (mode === 'english') {
        const recent = existingTail.trim().split(/\s+/).slice(-6);
        return buildEnglishChunk(75, recent);
    }
    if (mode === 'code') {
        return buildShuffledSnippets(CODE_SNIPPETS, 5, existingTail);
    }
    if (mode === 'cli') {
        return buildShuffledSnippets(CLI_SNIPPETS, 5, existingTail);
    }
    return buildShuffledSnippets(PUNCT_SENTENCES, 5, existingTail);
}

export function mountTypeRacer(
    container: HTMLElement,
    guideMount: HTMLElement,
    callbacks: ModuleCallbacks
): { focusInput: (startGauntlet?: boolean) => void; isActive: () => boolean; stop: () => void } {
    guideMount.innerHTML = getTypeRacerGuideHtml();

    // Typing on a touch keyboard is slow going, so there it is the one English race, also in the daily run
    const isTouch = window.matchMedia('(pointer: coarse)').matches;

    const run = {
        mode: 'english' as RaceMode,
        gauntletActive: false,
        gauntletIdx: 0,
        gauntletResults: [] as StageOutcome[],
        gauntletMistyped: {} as Record<string, number | undefined>,
        stageWaiting: false,
        active: false,
        finished: false,
        focused: false,
        targetText: buildPromptText('english'),
        typedText: '',
        startedAt: 0,
        timerId: undefined as number | undefined,
        totalKeystrokes: 0,
        correctKeystrokes: 0,
        mistypedMap: {} as Record<string, number | undefined>
    };

    container.innerHTML = `
        <div class="tr-shell">
            <div class="zm-toolbar">
                <div class="tr-controls-left${isTouch ? ' is-hidden' : ''}">
                    <div class="tr-mode-pills" id="tr-modes">
                        <button type="button" class="preset-chip-btn active" data-tr-mode="english">1. English (30s)</button>
                        <button type="button" class="preset-chip-btn" data-tr-mode="code">2. Code Syntax (30s)</button>
                        <button type="button" class="preset-chip-btn" data-tr-mode="cli">3. Terminal CLI (30s)</button>
                        <button type="button" class="preset-chip-btn" data-tr-mode="punctuation">4. Punctuation &amp; # (30s)</button>
                    </div>
                    <button type="button" class="btn-action-pill highlight" id="tr-gauntlet-btn">
                        4-Mode Gauntlet (2m)
                    </button>
                </div>
                <div class="zm-live-pb" id="tr-pb">PBs · --</div>
            </div>

            <div class="tr-gauntlet-strip is-hidden" id="tr-gauntlet-strip"></div>

            <div class="zm-hud-bar">
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">TIME</span>
                    <span class="zm-hud-v font-mono" id="tr-timer-val">${TIMED_SEC}s</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">NET WPM</span>
                    <span class="zm-hud-v font-mono" id="tr-wpm-val">0</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">RAW WPM</span>
                    <span class="zm-hud-v font-mono" id="tr-raw-val">0</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">ACCURACY</span>
                    <span class="zm-hud-v font-mono" id="tr-acc-val">100%</span>
                </div>
            </div>

            <div class="tr-race-track">
                <div class="tr-race-fill" id="tr-race-fill"></div>
            </div>

            <div class="tr-arena" id="tr-arena">
                <input
                    type="text"
                    class="tr-hidden-input"
                    id="tr-hidden-input"
                    autocomplete="off"
                    autocapitalize="none"
                    autocorrect="off"
                    spellcheck="false"
                    data-1p-ignore
                    data-lpignore="true"
                    data-bwignore="true"
                    data-protonpass-ignore="true"
                    data-form-type="other"
                    enterkeyhint="done"
                    aria-label="TypeRacer text input"
                />
                <div class="tr-text-flow" id="tr-text-flow"></div>
                <div class="tr-arena-footer">
                    <span class="pill-badge" id="tr-focus-pill">Click here &amp; start typing to begin</span>
                    <div class="tr-footer-actions">
                        <button type="button" class="btn-action-primary is-hidden" id="tr-next-stage-btn">
                            Start Next Stage (Enter)
                        </button>
                        <button type="button" class="btn-action-pill" id="tr-reset-btn">New Text / Reset (Esc)</button>
                    </div>
                </div>
            </div>

            <div class="zm-results-panel is-hidden" id="tr-results-view"></div>
        </div>
    `;

    const modeBtns = container.querySelectorAll<HTMLButtonElement>('[data-tr-mode]');
    const gauntletBtn = container.querySelector<HTMLButtonElement>('#tr-gauntlet-btn');
    const gauntletStrip = container.querySelector<HTMLElement>('#tr-gauntlet-strip');
    const pbEl = container.querySelector<HTMLElement>('#tr-pb');
    const timerValEl = container.querySelector<HTMLElement>('#tr-timer-val');
    const wpmValEl = container.querySelector<HTMLElement>('#tr-wpm-val');
    const rawValEl = container.querySelector<HTMLElement>('#tr-raw-val');
    const accValEl = container.querySelector<HTMLElement>('#tr-acc-val');
    const raceFillEl = container.querySelector<HTMLElement>('#tr-race-fill');

    const arenaEl = container.querySelector<HTMLElement>('#tr-arena');
    const hiddenInput = container.querySelector<HTMLInputElement>('#tr-hidden-input');
    const textFlowEl = container.querySelector<HTMLElement>('#tr-text-flow');
    const focusPill = container.querySelector<HTMLElement>('#tr-focus-pill');
    const nextStageBtn = container.querySelector<HTMLButtonElement>('#tr-next-stage-btn');
    const resetBtn = container.querySelector<HTMLButtonElement>('#tr-reset-btn');
    const resultsView = container.querySelector<HTMLElement>('#tr-results-view');

    function refreshPb(): void {
        const pbs = callbacks.getState().pbs;
        const m = pbs.typeRacerBestByMode;
        const segs = (isTouch ? GAUNTLET_ORDER.slice(0, 1) : GAUNTLET_ORDER).map(modeKey => {
            const val = m[modeKey] ?? 0;
            return `${MODE_SHORT[modeKey]}: ${val > 0 ? `${val}` : '--'}`;
        });
        if (pbEl) {
            pbEl.textContent = `PBs (WPM) · ${segs.join(' | ')}`;
        }
    }

    function syncModePills(): void {
        modeBtns.forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-tr-mode') === run.mode);
        });
        if (gauntletBtn) {
            gauntletBtn.textContent = run.gauntletActive ? 'Exit 4-Mode Gauntlet' : '4-Mode Gauntlet (2m)';
        }
    }

    function renderGauntletStrip(): void {
        if (!gauntletStrip) return;
        gauntletStrip.classList.toggle('is-hidden', !run.gauntletActive);
        if (!run.gauntletActive) return;

        gauntletStrip.innerHTML = GAUNTLET_ORDER.map((modeKey, idx) => {
            const done = run.gauntletResults.find(r => r.mode === modeKey);
            const isCurrent = !done && idx === run.gauntletIdx;
            const cls = done ? 'is-done' : isCurrent ? 'is-active' : '';
            const statusTxt = done ? `${done.netWpm} WPM` : isCurrent ? 'Current' : 'Next';
            return `<div class="tr-g-chip ${cls}">${idx + 1}. ${MODE_SHORT[modeKey]} · ${statusTxt}</div>`;
        }).join('');
    }

    function computeMetrics(): { netWpm: number; rawWpm: number; accPct: number; correctChars: number } {
        let correctChars = 0;
        for (let i = 0; i < run.typedText.length; i++) {
            if (run.typedText[i] === run.targetText[i]) correctChars += 1;
        }

        const elapsedMin =
            run.active || run.finished || run.stageWaiting
                ? Math.max((performance.now() - run.startedAt) / 60000, 1 / 120)
                : 1 / 120;
        const netWpm = run.active || run.finished || run.stageWaiting ? Math.round(correctChars / 5 / elapsedMin) : 0;
        const rawWpm =
            run.active || run.finished || run.stageWaiting ? Math.round(run.typedText.length / 5 / elapsedMin) : 0;
        const accPct = run.totalKeystrokes > 0 ? Math.round((run.correctKeystrokes / run.totalKeystrokes) * 100) : 100;
        return { netWpm, rawWpm, accPct, correctChars };
    }

    function updateHud(): void {
        const { netWpm, rawWpm, accPct } = computeMetrics();
        if (wpmValEl) wpmValEl.textContent = String(netWpm);
        if (rawValEl) rawValEl.textContent = String(rawWpm);
        if (accValEl) accValEl.textContent = `${accPct}%`;

        const pct = Math.min(100, Math.round((run.typedText.length / Math.max(1, run.targetText.length)) * 100));
        if (raceFillEl) {
            raceFillEl.style.width = `${pct}%`;
            raceFillEl.classList.toggle('is-done', run.finished || pct >= 100);
        }

        if (timerValEl) {
            if (run.active) {
                const elapsedSec = (performance.now() - run.startedAt) / 1000;
                const rem = Math.max(0, Math.ceil(TIMED_SEC - elapsedSec));
                timerValEl.textContent = `${rem}s`;
                timerValEl.classList.toggle('text-rose', rem <= 5);
            } else if (run.finished || run.stageWaiting) {
                timerValEl.textContent = '0s';
                timerValEl.classList.remove('text-rose');
            } else {
                timerValEl.textContent = `${TIMED_SEC}s`;
                timerValEl.classList.remove('text-rose');
            }
        }
    }

    function renderTextFlow(): void {
        if (!textFlowEl) return;
        const cursorIdx = run.typedText.length;
        const chunks: string[] = [];

        for (let i = 0; i < run.targetText.length; i++) {
            const expected = run.targetText[i] as string;
            const safeChar = expected === ' ' ? ' ' : escapeHtml(expected);
            let cls = 'tr-ch';

            if (i < cursorIdx) {
                cls += run.typedText[i] === expected ? ' is-correct' : ' is-wrong';
            } else if (i === cursorIdx && !run.finished && !run.stageWaiting) {
                cls += ' is-current';
            }

            chunks.push(`<span class="${cls}">${safeChar}</span>`);
        }

        textFlowEl.innerHTML = chunks.join('');
        const currentEl = textFlowEl.querySelector<HTMLElement>('.tr-ch.is-current');
        if (currentEl && textFlowEl.scrollHeight > textFlowEl.clientHeight) {
            const targetTop = currentEl.offsetTop - textFlowEl.clientHeight / 2 + currentEl.offsetHeight / 2;
            textFlowEl.scrollTop = Math.max(0, targetTop);
        }
    }

    function syncFocusUi(): void {
        const locked = run.finished || run.stageWaiting;
        arenaEl?.classList.toggle('is-focused', run.focused && !locked);
        arenaEl?.classList.toggle('is-finished', run.finished);
        nextStageBtn?.classList.toggle('is-hidden', !run.stageWaiting);
        if (nextStageBtn && run.stageWaiting) {
            const nextMode = GAUNTLET_ORDER[run.gauntletIdx] as RaceMode;
            nextStageBtn.textContent = `Start Stage ${run.gauntletIdx + 1}/4: ${MODE_LABELS[nextMode]} (Enter)`;
        }

        if (focusPill) {
            if (run.finished) {
                focusPill.textContent = '✓ Complete · Click "Next Race" or Reset to play again';
            } else if (run.stageWaiting) {
                const prevResult = run.gauntletResults[run.gauntletResults.length - 1] as StageOutcome;
                const nextMode = GAUNTLET_ORDER[run.gauntletIdx] as RaceMode;
                focusPill.textContent = `✓ ${MODE_LABELS[prevResult.mode]}: ${prevResult.netWpm} WPM · Press Enter for ${MODE_LABELS[nextMode]}`;
            } else if (run.active) {
                focusPill.textContent = run.gauntletActive
                    ? `Stage ${run.gauntletIdx + 1}/4 (${MODE_LABELS[run.mode]}) live · Esc to reset`
                    : 'Race live · Type cleanly (Esc to reset)';
            } else if (run.focused) {
                focusPill.textContent = run.gauntletActive
                    ? `Stage ${run.gauntletIdx + 1}/4 (${MODE_LABELS[run.mode]}) ready · Start typing`
                    : 'Ready · Start typing to start clock';
            } else {
                focusPill.textContent = 'Click here & start typing to begin';
            }
            focusPill.classList.toggle('is-complete', run.focused || run.finished || run.stageWaiting);
        }
    }

    function prepareStage(mode: RaceMode): void {
        window.clearInterval(run.timerId);
        run.mode = mode;
        run.active = false;
        run.stageWaiting = false;
        run.finished = false;
        run.typedText = '';
        run.totalKeystrokes = 0;
        run.correctKeystrokes = 0;
        run.mistypedMap = {};
        run.targetText = buildPromptText(mode);

        if (hiddenInput) {
            hiddenInput.disabled = false;
            hiddenInput.value = '';
        }

        syncModePills();
        renderGauntletStrip();
        renderTextFlow();
        updateHud();
        syncFocusUi();
    }

    function resetRace(generateFreshText: boolean, keepGauntlet = false): void {
        window.clearInterval(run.timerId);
        if (!keepGauntlet) {
            run.gauntletIdx = 0;
            run.gauntletResults = [];
            run.gauntletMistyped = {};
        }
        if (run.gauntletActive && !keepGauntlet) {
            run.mode = GAUNTLET_ORDER[0] as (typeof GAUNTLET_ORDER)[number];
        }
        run.active = false;
        run.stageWaiting = false;
        run.finished = false;
        run.typedText = '';
        run.totalKeystrokes = 0;
        run.correctKeystrokes = 0;
        run.mistypedMap = {};
        if (hiddenInput) {
            hiddenInput.disabled = false;
            hiddenInput.value = '';
        }
        if (generateFreshText) run.targetText = buildPromptText(run.mode);

        resultsView?.classList.add('is-hidden');
        syncModePills();
        renderGauntletStrip();
        renderTextFlow();
        updateHud();
        syncFocusUi();
    }

    function recordModePb(mode: RaceMode, netWpm: number, accPct: number, correctChars: number): boolean {
        const state = callbacks.getState();
        const qualified = accPct >= 80 && correctChars >= 12;
        if (!qualified) return false;

        const prevModePb = state.pbs.typeRacerBestByMode[mode] ?? 0;
        const isModePb = netWpm > prevModePb;
        if (isModePb) {
            state.pbs.typeRacerBestByMode[mode] = netWpm;
        }
        if (netWpm > state.pbs.typeRacerBestWpm) {
            state.pbs.typeRacerBestWpm = netWpm;
        }
        callbacks.persist();
        return isModePb;
    }

    function renderWeakKeysHtml(map: Record<string, number | undefined>): string {
        const weakKeys = Object.entries(map)
            .filter((entry): entry is [string, number] => typeof entry[1] === 'number' && entry[1] > 0)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6);

        if (weakKeys.length === 0) return '';
        return `
            <div class="zm-slowest-box">
                <span class="zm-hud-k">MISTYPED CHARACTERS TO DRILL</span>
                <div class="tr-weak-keys">
                    ${weakKeys
                        .map(([ch, cnt]) => {
                            const disp = ch === ' ' ? 'Space' : escapeHtml(ch);
                            return `<span class="tr-weak-pill font-mono"><code>${disp}</code> (${cnt}×)</span>`;
                        })
                        .join('')}
                </div>
            </div>
        `;
    }

    function finishSingleOrGauntlet(): void {
        window.clearInterval(run.timerId);
        const { netWpm, rawWpm, accPct, correctChars } = computeMetrics();
        const elapsedSec = Math.max(1, (performance.now() - run.startedAt) / 1000);
        run.active = false;
        run.focused = false;

        if (hiddenInput) {
            hiddenInput.disabled = true;
            hiddenInput.blur();
        }

        const isNewModePb = recordModePb(run.mode, netWpm, accPct, correctChars);
        refreshPb();

        if (run.gauntletActive) {
            run.gauntletResults.push({
                mode: run.mode,
                netWpm,
                rawWpm,
                accPct,
                isNewPb: isNewModePb
            });
            Object.entries(run.mistypedMap).forEach(([ch, cnt]) => {
                if (typeof cnt === 'number' && cnt > 0) {
                    run.gauntletMistyped[ch] = (run.gauntletMistyped[ch] ?? 0) + cnt;
                }
            });

            if (run.gauntletIdx < GAUNTLET_ORDER.length - 1) {
                run.gauntletIdx += 1;
                run.stageWaiting = true;
                run.mode = GAUNTLET_ORDER[run.gauntletIdx] as (typeof GAUNTLET_ORDER)[number];
                run.targetText = buildPromptText(run.mode);
                run.typedText = '';
                syncModePills();
                renderGauntletStrip();
                renderTextFlow();
                updateHud();
                syncFocusUi();
                nextStageBtn?.focus({ preventScroll: true });
                return;
            }

            run.stageWaiting = false;
            run.finished = true;
            renderGauntletStrip();
            renderTextFlow();
            updateHud();
            syncFocusUi();

            const count = run.gauntletResults.length;
            const avgWpm = Math.round(run.gauntletResults.reduce((sum, r) => sum + r.netWpm, 0) / count);
            const avgAcc = Math.round(run.gauntletResults.reduce((sum, r) => sum + r.accPct, 0) / count);
            const anyNewPb = run.gauntletResults.some(r => r.isNewPb);
            const pbs = callbacks.getState().pbs.typeRacerBestByMode;

            if (resultsView) {
                resultsView.innerHTML = `
                    <div class="zm-results-header">
                        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                            <strong style="font-size:0.92rem;">4-Mode Gauntlet Complete · Avg ${avgWpm} WPM (${avgAcc}% acc)</strong>
                            ${anyNewPb ? '<span class="pill-badge is-complete">★ NEW PB RECORD</span>' : ''}
                        </div>
                        <button type="button" class="btn-action-pill highlight" id="tr-retry-btn">Run Gauntlet Again</button>
                    </div>
                    <div class="zm-stats-quad">
                        ${run.gauntletResults
                            .map(r => {
                                const best = pbs[r.mode] ?? r.netWpm;
                                return `
                                    <div class="zm-stat-box">
                                        <span class="zm-hud-k">${MODE_LABELS[r.mode].toUpperCase()}</span>
                                        <strong class="font-mono">${r.netWpm} WPM (${r.accPct}%)</strong>
                                        <span class="muted-note font-mono">PB: ${best} WPM${r.isNewPb ? ' ★' : ''}</span>
                                    </div>
                                `;
                            })
                            .join('')}
                    </div>
                    ${renderWeakKeysHtml(run.gauntletMistyped)}
                `;
                resultsView.classList.remove('is-hidden');
                resultsView.querySelector<HTMLButtonElement>('#tr-retry-btn')?.addEventListener('click', () => {
                    resetRace(true, false);
                    hiddenInput?.focus({ preventScroll: true });
                });
            }

            const summary = run.gauntletResults.map(r => `${MODE_SHORT[r.mode]} ${r.netWpm}`).join(' · ');
            callbacks.onModuleComplete('type-racer', avgWpm, summary, anyNewPb);
            return;
        }

        run.finished = true;
        renderTextFlow();
        updateHud();
        syncFocusUi();

        if (resultsView) {
            resultsView.innerHTML = `
                <div class="zm-results-header">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong style="font-size:0.92rem;">${MODE_LABELS[run.mode]}: ${netWpm} WPM (${accPct}% accuracy)</strong>
                        ${isNewModePb ? '<span class="pill-badge is-complete">★ NEW MODE PB</span>' : ''}
                    </div>
                    <button type="button" class="btn-action-pill highlight" id="tr-retry-btn">Next Race</button>
                </div>
                <div class="zm-stats-quad">
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">NET WPM</span>
                        <strong class="font-mono">${netWpm}</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">RAW WPM</span>
                        <strong class="font-mono">${rawWpm}</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">ACCURACY</span>
                        <strong class="font-mono">${accPct}%</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">DURATION</span>
                        <strong class="font-mono">${elapsedSec.toFixed(1)}s</strong>
                    </div>
                </div>
                ${renderWeakKeysHtml(run.mistypedMap)}
            `;
            resultsView.classList.remove('is-hidden');
            resultsView.querySelector<HTMLButtonElement>('#tr-retry-btn')?.addEventListener('click', () => {
                resetRace(true);
                hiddenInput?.focus({ preventScroll: true });
            });
        }

        callbacks.onModuleComplete(
            'type-racer',
            netWpm,
            `${MODE_SHORT[run.mode]} ${netWpm} WPM (${accPct}%)`,
            isNewModePb
        );
    }

    function startClockIfNeeded(): void {
        if (run.active || run.finished || run.stageWaiting) return;
        run.active = true;
        run.startedAt = performance.now();
        resultsView?.classList.add('is-hidden');
        callbacks.onModuleStart('type-racer');
        syncFocusUi();

        run.timerId = window.setInterval(() => {
            updateHud();
            const elapsedSec = (performance.now() - run.startedAt) / 1000;
            if (elapsedSec >= TIMED_SEC) {
                finishSingleOrGauntlet();
            }
        }, 120);
    }

    function unlockAndFocusNextStage(): void {
        if (!run.stageWaiting) return;
        prepareStage(GAUNTLET_ORDER[run.gauntletIdx] as RaceMode);
        hiddenInput?.focus({ preventScroll: true });
    }

    if (hiddenInput) {
        const inputEl = hiddenInput;

        // The email layout turns off autocorrect, which otherwise rewrites earlier text mid-race
        if (isTouch) inputEl.inputMode = 'email';

        inputEl.addEventListener('focus', () => {
            if (run.finished || run.stageWaiting) {
                inputEl.blur();
                return;
            }
            run.focused = true;
            syncFocusUi();
        });

        inputEl.addEventListener('blur', () => {
            run.focused = false;
            syncFocusUi();
        });

        inputEl.addEventListener('keydown', (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                resetRace(true, false);
            }
        });

        inputEl.addEventListener('input', () => {
            if (run.finished || run.stageWaiting) return;

            const normalized = normalizeMobileInput(inputEl.value);
            const nextVal = normalized.slice(0, run.targetText.length);
            if (nextVal !== inputEl.value) {
                inputEl.value = nextVal;
            }

            if (nextVal.length > run.typedText.length) {
                startClockIfNeeded();
                for (let idx = run.typedText.length; idx < nextVal.length; idx++) {
                    run.totalKeystrokes += 1;
                    const expectedChar = run.targetText[idx] as string;
                    if (nextVal[idx] === expectedChar) {
                        run.correctKeystrokes += 1;
                    } else {
                        run.mistypedMap[expectedChar] = (run.mistypedMap[expectedChar] ?? 0) + 1;
                    }
                }
            }

            run.typedText = nextVal;

            if (run.typedText.length >= run.targetText.length - 15) {
                run.targetText += ' ' + buildPromptText(run.mode, run.targetText);
            }

            renderTextFlow();
            updateHud();
        });
    }

    arenaEl?.addEventListener('click', () => {
        if (run.finished || run.stageWaiting) return;
        hiddenInput?.focus({ preventScroll: true });
    });

    nextStageBtn?.addEventListener('click', e => {
        e.stopPropagation();
        unlockAndFocusNextStage();
    });

    resetBtn?.addEventListener('click', e => {
        e.stopPropagation();
        resetRace(true, false);
        hiddenInput?.focus({ preventScroll: true });
    });

    gauntletBtn?.addEventListener('click', () => {
        run.gauntletActive = !run.gauntletActive;
        resetRace(true, false);
        hiddenInput?.focus({ preventScroll: true });
    });

    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const selected = btn.getAttribute('data-tr-mode') as RaceMode | null;
            if (!selected) return;
            run.gauntletActive = false;
            run.mode = selected;
            resetRace(true, false);
        });
    });

    refreshPb();
    resetRace(false, false);

    return {
        focusInput: (startGauntlet = false): void => {
            if (startGauntlet && !isTouch && !run.gauntletActive && !run.active) {
                run.gauntletActive = true;
                resetRace(true, false);
            }
            if (run.stageWaiting) {
                unlockAndFocusNextStage();
            } else if (run.finished) {
                resultsView?.querySelector<HTMLButtonElement>('#tr-retry-btn')?.focus({ preventScroll: true });
            } else {
                hiddenInput?.focus({ preventScroll: true });
            }
        },
        isActive: (): boolean => run.active,
        stop: (): void => {
            if (run.active) resetRace(false, false);
        }
    };
}
