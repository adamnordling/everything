import type { ModuleCallbacks } from '../../types';
import { getZetamacGuideHtml } from './zetamacGuide';
import { escapeHtml } from '../../../../core/dom';

type OpSymbol = '+' | '-' | '×' | '÷';
type PresetId = 'warmup' | 'classic' | 'sprint' | 'quant' | 'custom';

interface ZetamacConfig {
    preset: PresetId;
    durationSec: number;
    enableAdd: boolean;
    enableSub: boolean;
    enableMul: boolean;
    enableDiv: boolean;
    addMinA: number;
    addMaxA: number;
    addMinB: number;
    addMaxB: number;
    mulMinA: number;
    mulMaxA: number;
    mulMinB: number;
    mulMaxB: number;
}

interface QuestionItem {
    op: OpSymbol;
    prompt: string;
    answer: number;
}

interface SolvedRecord {
    op: OpSymbol;
    prompt: string;
    answer: number;
    elapsedMs: number;
    clean: boolean;
}

const PRESETS: Record<Exclude<PresetId, 'custom'>, Omit<ZetamacConfig, 'preset'>> = {
    warmup: {
        durationSec: 60,
        enableAdd: true,
        enableSub: true,
        enableMul: true,
        enableDiv: true,
        addMinA: 2,
        addMaxA: 50,
        addMinB: 2,
        addMaxB: 50,
        mulMinA: 2,
        mulMaxA: 12,
        mulMinB: 2,
        mulMaxB: 20
    },
    classic: {
        durationSec: 120,
        enableAdd: true,
        enableSub: true,
        enableMul: true,
        enableDiv: true,
        addMinA: 2,
        addMaxA: 100,
        addMinB: 2,
        addMaxB: 100,
        mulMinA: 2,
        mulMaxA: 12,
        mulMinB: 2,
        mulMaxB: 100
    },
    sprint: {
        durationSec: 60,
        enableAdd: true,
        enableSub: true,
        enableMul: true,
        enableDiv: true,
        addMinA: 2,
        addMaxA: 100,
        addMinB: 2,
        addMaxB: 100,
        mulMinA: 2,
        mulMaxA: 12,
        mulMinB: 2,
        mulMaxB: 100
    },
    quant: {
        durationSec: 120,
        enableAdd: true,
        enableSub: true,
        enableMul: true,
        enableDiv: true,
        addMinA: 12,
        addMaxA: 250,
        addMinB: 12,
        addMaxB: 250,
        mulMinA: 12,
        mulMaxA: 29,
        mulMinB: 12,
        mulMaxB: 99
    }
};

function randInt(min: number, max: number): number {
    const lo = Math.min(min, max);
    const hi = Math.max(min, max);
    return Math.floor(Math.random() * (hi - lo + 1)) + lo;
}

export function mountZetamac(
    container: HTMLElement,
    guideMount: HTMLElement,
    callbacks: ModuleCallbacks
): { focusInput: () => void; start: () => void; isActive: () => boolean; stop: () => void } {
    guideMount.innerHTML = getZetamacGuideHtml();

    let cfg: ZetamacConfig = { preset: 'classic', ...PRESETS.classic };
    let isRunning = false;
    let rangesOpen = false;
    let timerId: number | undefined;
    let startTimestamp = 0;
    let currentQ: QuestionItem | null = null;
    let qStartTimestamp = 0;
    let qHadMistake = false;
    let solved: SolvedRecord[] = [];
    let currentStreak = 0;

    container.innerHTML = `
        <div class="zm-shell">
            <!-- PRESET & CONFIG BAR -->
            <div class="zm-toolbar">
                <div class="zm-presets" id="zm-presets">
                    <button type="button" class="preset-chip-btn" data-preset="warmup">1. Warmup (60s)</button>
                    <button type="button" class="preset-chip-btn active" data-preset="classic">2. Classic (120s)</button>
                    <button type="button" class="preset-chip-btn" data-preset="sprint">3. Sprint (60s)</button>
                    <button type="button" class="preset-chip-btn" data-preset="quant">4. Quant Pro (120s)</button>
                    <button type="button" class="preset-chip-btn" data-preset="custom">Custom</button>
                </div>
                <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                    <span class="zm-live-pb" id="zm-preset-pb">Preset PB: --</span>
                    <button type="button" class="btn-action-pill" id="zm-toggle-ranges-btn">Show Ranges ▾</button>
                </div>
            </div>

            <!-- ALWAYS-VISIBLE ACTIVE RANGE SUMMARY -->
            <div class="zm-range-summary font-mono" id="zm-range-summary"></div>

            <!-- EXPANDABLE RANGES DRAWER (FOR ANY PRESET) -->
            <div class="zm-custom-panel is-hidden" id="zm-custom-panel">
                <div class="zm-custom-grid">
                    <label class="zm-range-row">
                        <input type="checkbox" id="zm-op-add" class="task-check-custom" checked />
                        <span>Addition (+)</span>
                        <span class="zm-range-nums">
                            <input type="number" id="zm-add-min-a" class="zm-mini-num" value="2" /> –
                            <input type="number" id="zm-add-max-a" class="zm-mini-num" value="100" />
                            <span>+</span>
                            <input type="number" id="zm-add-min-b" class="zm-mini-num" value="2" /> –
                            <input type="number" id="zm-add-max-b" class="zm-mini-num" value="100" />
                        </span>
                    </label>
                    <label class="zm-range-row">
                        <input type="checkbox" id="zm-op-sub" class="task-check-custom" checked />
                        <span>Subtraction (−)</span>
                        <span class="muted-note">Uses Addition range in reverse</span>
                    </label>
                    <label class="zm-range-row">
                        <input type="checkbox" id="zm-op-mul" class="task-check-custom" checked />
                        <span>Multiplication (×)</span>
                        <span class="zm-range-nums">
                            <input type="number" id="zm-mul-min-a" class="zm-mini-num" value="2" /> –
                            <input type="number" id="zm-mul-max-a" class="zm-mini-num" value="12" />
                            <span>×</span>
                            <input type="number" id="zm-mul-min-b" class="zm-mini-num" value="2" /> –
                            <input type="number" id="zm-mul-max-b" class="zm-mini-num" value="100" />
                        </span>
                    </label>
                    <label class="zm-range-row">
                        <input type="checkbox" id="zm-op-div" class="task-check-custom" checked />
                        <span>Division (÷)</span>
                        <span class="muted-note">Uses Multiplication range in reverse</span>
                    </label>
                    <label class="zm-range-row">
                        <span>Duration (sec):</span>
                        <select id="zm-duration-select" class="select-studio">
                            <option value="30">30s</option>
                            <option value="60">60s</option>
                            <option value="120" selected>120s</option>
                            <option value="300">300s</option>
                        </select>
                        <span class="muted-note">Editing any range switches to Custom</span>
                    </label>
                </div>
            </div>

            <!-- LIVE HUD -->
            <div class="zm-hud-bar">
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">TIME</span>
                    <span class="zm-hud-v font-mono" id="zm-time-left">02:00</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">SCORE</span>
                    <span class="zm-hud-v font-mono" id="zm-score">0</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">PACE (QPM)</span>
                    <span class="zm-hud-v font-mono" id="zm-qpm">0.0</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">VS PB</span>
                    <span class="zm-hud-v font-mono" id="zm-pace-delta">--</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">CLEAN %</span>
                    <span class="zm-hud-v font-mono" id="zm-clean-pct">100%</span>
                </div>
            </div>

            <!-- PLAY ARENA -->
            <div class="zm-arena" id="zm-arena">
                <div class="zm-idle-overlay" id="zm-idle-view">
                    <p class="zm-idle-copy">
                        Auto-submits the instant your answer matches — no <kbd>Enter</kbd> key needed.
                    </p>
                    <button type="button" class="btn-action-primary zm-start-btn" id="zm-start-btn">
                        Start Speed Math (120s)
                    </button>
                </div>

                <div class="zm-active-stage is-hidden" id="zm-active-view">
                    <div class="zm-equation-row">
                        <span class="zm-question-text font-mono" id="zm-question-text">12 × 8 =</span>
                        <input
                            type="text"
                            inputmode="numeric"
                            autocomplete="off"
                            spellcheck="false"
                            class="zm-answer-input font-mono"
                            id="zm-answer-input"
                            aria-label="Mental math answer"
                        />
                    </div>
                    <div class="zm-active-actions">
                        <span class="muted-note" id="zm-streak-label">Streak: 0</span>
                        <button type="button" class="btn-action-pill" id="zm-abort-btn">Reset / Stop</button>
                    </div>
                </div>
            </div>

            <!-- POST-RUN DIAGNOSTICS -->
            <div class="zm-results-panel is-hidden" id="zm-results-view"></div>
        </div>
    `;

    const presetBtns = container.querySelectorAll<HTMLButtonElement>('#zm-presets .preset-chip-btn');
    const presetPbEl = container.querySelector<HTMLElement>('#zm-preset-pb');
    const toggleRangesBtn = container.querySelector<HTMLButtonElement>('#zm-toggle-ranges-btn');
    const rangeSummaryEl = container.querySelector<HTMLElement>('#zm-range-summary');
    const customPanel = container.querySelector<HTMLElement>('#zm-custom-panel');

    const opAddEl = container.querySelector<HTMLInputElement>('#zm-op-add');
    const opSubEl = container.querySelector<HTMLInputElement>('#zm-op-sub');
    const opMulEl = container.querySelector<HTMLInputElement>('#zm-op-mul');
    const opDivEl = container.querySelector<HTMLInputElement>('#zm-op-div');
    const addMinAEl = container.querySelector<HTMLInputElement>('#zm-add-min-a');
    const addMaxAEl = container.querySelector<HTMLInputElement>('#zm-add-max-a');
    const addMinBEl = container.querySelector<HTMLInputElement>('#zm-add-min-b');
    const addMaxBEl = container.querySelector<HTMLInputElement>('#zm-add-max-b');
    const mulMinAEl = container.querySelector<HTMLInputElement>('#zm-mul-min-a');
    const mulMaxAEl = container.querySelector<HTMLInputElement>('#zm-mul-max-a');
    const mulMinBEl = container.querySelector<HTMLInputElement>('#zm-mul-min-b');
    const mulMaxBEl = container.querySelector<HTMLInputElement>('#zm-mul-max-b');
    const durationSelect = container.querySelector<HTMLSelectElement>('#zm-duration-select');

    const timeLeftEl = container.querySelector<HTMLElement>('#zm-time-left');
    const scoreEl = container.querySelector<HTMLElement>('#zm-score');
    const qpmEl = container.querySelector<HTMLElement>('#zm-qpm');
    const paceDeltaEl = container.querySelector<HTMLElement>('#zm-pace-delta');
    const cleanPctEl = container.querySelector<HTMLElement>('#zm-clean-pct');
    const streakLabelEl = container.querySelector<HTMLElement>('#zm-streak-label');

    const idleView = container.querySelector<HTMLElement>('#zm-idle-view');
    const activeView = container.querySelector<HTMLElement>('#zm-active-view');
    const resultsView = container.querySelector<HTMLElement>('#zm-results-view');
    const startBtn = container.querySelector<HTMLButtonElement>('#zm-start-btn');
    const abortBtn = container.querySelector<HTMLButtonElement>('#zm-abort-btn');
    const questionTextEl = container.querySelector<HTMLElement>('#zm-question-text');
    const answerInput = container.querySelector<HTMLInputElement>('#zm-answer-input');
    const arenaEl = container.querySelector<HTMLElement>('#zm-arena');

    function formatSec(sec: number): string {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function getCurrentPb(): number {
        const state = callbacks.getState();
        return state.pbs.zetamacByPreset[cfg.preset] ?? 0;
    }

    function syncInputsFromConfig(): void {
        if (opAddEl) opAddEl.checked = cfg.enableAdd;
        if (opSubEl) opSubEl.checked = cfg.enableSub;
        if (opMulEl) opMulEl.checked = cfg.enableMul;
        if (opDivEl) opDivEl.checked = cfg.enableDiv;
        if (addMinAEl) addMinAEl.value = String(cfg.addMinA);
        if (addMaxAEl) addMaxAEl.value = String(cfg.addMaxA);
        if (addMinBEl) addMinBEl.value = String(cfg.addMinB);
        if (addMaxBEl) addMaxBEl.value = String(cfg.addMaxB);
        if (mulMinAEl) mulMinAEl.value = String(cfg.mulMinA);
        if (mulMaxAEl) mulMaxAEl.value = String(cfg.mulMaxA);
        if (mulMinBEl) mulMinBEl.value = String(cfg.mulMinB);
        if (mulMaxBEl) mulMaxBEl.value = String(cfg.mulMaxB);
        if (durationSelect) durationSelect.value = String(cfg.durationSec);
    }

    function syncConfigFromInputs(): void {
        const nextAdd = opAddEl?.checked ?? true;
        const nextSub = opSubEl?.checked ?? true;
        const nextMul = opMulEl?.checked ?? true;
        const nextDiv = opDivEl?.checked ?? true;

        if (!nextAdd && !nextSub && !nextMul && !nextDiv) {
            if (opAddEl) opAddEl.checked = true;
            cfg.enableAdd = true;
        } else {
            cfg.enableAdd = nextAdd;
            cfg.enableSub = nextSub;
            cfg.enableMul = nextMul;
            cfg.enableDiv = nextDiv;
        }

        cfg.addMinA = Math.max(0, parseInt(addMinAEl?.value ?? '2', 10) || 2);
        cfg.addMaxA = Math.max(cfg.addMinA, parseInt(addMaxAEl?.value ?? '100', 10) || 100);
        cfg.addMinB = Math.max(0, parseInt(addMinBEl?.value ?? '2', 10) || 2);
        cfg.addMaxB = Math.max(cfg.addMinB, parseInt(addMaxBEl?.value ?? '100', 10) || 100);
        cfg.mulMinA = Math.max(2, parseInt(mulMinAEl?.value ?? '2', 10) || 2);
        cfg.mulMaxA = Math.max(cfg.mulMinA, parseInt(mulMaxAEl?.value ?? '12', 10) || 12);
        cfg.mulMinB = Math.max(2, parseInt(mulMinBEl?.value ?? '2', 10) || 2);
        cfg.mulMaxB = Math.max(cfg.mulMinB, parseInt(mulMaxBEl?.value ?? '100', 10) || 100);
        cfg.durationSec = parseInt(durationSelect?.value ?? '120', 10) || 120;
    }

    function refreshIdleLabels(): void {
        const pb = getCurrentPb();
        if (presetPbEl) {
            presetPbEl.textContent = pb > 0 ? `Preset PB: ${pb}` : 'Preset PB: --';
        }
        if (timeLeftEl && !isRunning) {
            timeLeftEl.textContent = formatSec(cfg.durationSec);
            timeLeftEl.classList.remove('text-rose');
        }
        if (startBtn) {
            startBtn.textContent = `Start Speed Math (${cfg.durationSec}s)`;
        }
        if (rangeSummaryEl) {
            const addParts = [cfg.enableAdd ? '+' : '', cfg.enableSub ? '−' : ''].filter(Boolean).join('/');
            const mulParts = [cfg.enableMul ? '×' : '', cfg.enableDiv ? '÷' : ''].filter(Boolean).join('/');
            const segs: string[] = [];
            if (addParts) segs.push(`${addParts}: (${cfg.addMinA}–${cfg.addMaxA}) & (${cfg.addMinB}–${cfg.addMaxB})`);
            if (mulParts) segs.push(`${mulParts}: (${cfg.mulMinA}–${cfg.mulMaxA}) × (${cfg.mulMinB}–${cfg.mulMaxB})`);
            segs.push(`${cfg.durationSec}s`);
            rangeSummaryEl.textContent = `Active Ranges: ${segs.join('  ·  ')}`;
        }
    }

    function generateQuestion(): QuestionItem {
        const ops: OpSymbol[] = [];
        if (cfg.enableAdd) ops.push('+');
        if (cfg.enableSub) ops.push('-');
        if (cfg.enableMul) ops.push('×');
        if (cfg.enableDiv) ops.push('÷');
        if (ops.length === 0) ops.push('+');

        for (let attempt = 0; attempt < 8; attempt++) {
            const op = ops[Math.floor(Math.random() * ops.length)] as OpSymbol;
            let prompt: string;
            let answer: number;

            if (op === '+') {
                const a = randInt(cfg.addMinA, cfg.addMaxA);
                const b = randInt(cfg.addMinB, cfg.addMaxB);
                prompt = `${a} + ${b} =`;
                answer = a + b;
            } else if (op === '-') {
                const a = randInt(cfg.addMinA, cfg.addMaxA);
                const b = randInt(cfg.addMinB, cfg.addMaxB);
                const sum = a + b;
                prompt = `${sum} − ${a} =`;
                answer = b;
            } else if (op === '×') {
                const a = randInt(cfg.mulMinA, cfg.mulMaxA);
                const b = randInt(cfg.mulMinB, cfg.mulMaxB);
                if (Math.random() < 0.5) {
                    prompt = `${a} × ${b} =`;
                } else {
                    prompt = `${b} × ${a} =`;
                }
                answer = a * b;
            } else {
                const a = randInt(cfg.mulMinA, cfg.mulMaxA);
                const b = randInt(cfg.mulMinB, cfg.mulMaxB);
                const prod = a * b;
                prompt = `${prod} ÷ ${a} =`;
                answer = b;
            }

            if (!currentQ || prompt !== currentQ.prompt) {
                return { op, prompt, answer };
            }
        }

        const fallbackA = randInt(cfg.addMinA, cfg.addMaxA);
        const fallbackB = randInt(cfg.addMinB, cfg.addMaxB);
        return { op: '+', prompt: `${fallbackA} + ${fallbackB} =`, answer: fallbackA + fallbackB };
    }

    function updateLiveHud(elapsedMs: number): void {
        const remainingSec = Math.max(0, Math.ceil((cfg.durationSec * 1000 - elapsedMs) / 1000));
        if (timeLeftEl) {
            timeLeftEl.textContent = formatSec(remainingSec);
            timeLeftEl.classList.toggle('text-rose', remainingSec <= 10 && isRunning);
        }

        const count = solved.length;
        if (scoreEl) scoreEl.textContent = String(count);

        const mins = Math.max(elapsedMs / 60000, 1 / 60);
        const qpm = count / mins;
        if (qpmEl) qpmEl.textContent = qpm.toFixed(1);

        const pb = getCurrentPb();
        if (paceDeltaEl) {
            if (pb > 0 && elapsedMs > 1500) {
                const expectedAtTime = (pb * elapsedMs) / (cfg.durationSec * 1000);
                const delta = Math.round(count - expectedAtTime);
                paceDeltaEl.textContent = delta >= 0 ? `+${delta}` : String(delta);
                paceDeltaEl.className = `zm-hud-v font-mono ${delta >= 0 ? 'text-mint' : 'text-rose'}`;
            } else {
                paceDeltaEl.textContent = '--';
                paceDeltaEl.className = 'zm-hud-v font-mono';
            }
        }

        const cleanCount = solved.filter(s => s.clean).length;
        const pct = count > 0 ? Math.round((cleanCount / count) * 100) : 100;
        if (cleanPctEl) cleanPctEl.textContent = `${pct}%`;
        if (streakLabelEl) streakLabelEl.textContent = `Streak: ${currentStreak}`;
    }

    function spawnNextQuestion(): void {
        currentQ = generateQuestion();
        qStartTimestamp = performance.now();
        qHadMistake = false;
        if (questionTextEl) questionTextEl.textContent = currentQ.prompt;
        if (answerInput) {
            answerInput.value = '';
            answerInput.focus({ preventScroll: true });
        }
    }

    function renderResults(isNewPb: boolean): void {
        if (!resultsView) return;
        const total = solved.length;
        const qpm = (total / cfg.durationSec) * 60;
        const cleanCount = solved.filter(s => s.clean).length;
        const acc = total > 0 ? Math.round((cleanCount / total) * 100) : 0;

        const sortedTimes = solved.map(s => s.elapsedMs).sort((a, b) => a - b);
        const avgMs = total > 0 ? Math.round(sortedTimes.reduce((a, b) => a + b, 0) / total) : 0;
        const medianMs = total > 0 ? Math.round(sortedTimes[Math.floor(total / 2)] as number) : 0;

        const opsOrder: OpSymbol[] = ['+', '-', '×', '÷'];
        let slowestOp: OpSymbol | null = null;
        let slowestAvg = 0;

        const opChunks: string[] = [];
        for (const op of opsOrder) {
            const items = solved.filter(s => s.op === op);
            if (items.length === 0) continue;
            const opAvg = Math.round(items.reduce((sum, i) => sum + i.elapsedMs, 0) / items.length);
            if (opAvg > slowestAvg) {
                slowestAvg = opAvg;
                slowestOp = op;
            }
            opChunks.push(`
                <div class="zm-op-chip">
                    <span class="zm-op-sym">${op}</span>
                    <span class="font-mono">${items.length} solved</span>
                    <span class="font-mono text-muted">${(opAvg / 1000).toFixed(2)}s avg</span>
                </div>
            `);
        }
        const opRowsHtml = opChunks.join('');
        const slowestThree = [...solved].sort((a, b) => b.elapsedMs - a.elapsedMs).slice(0, 3);

        resultsView.innerHTML = `
            <div class="zm-results-header">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <strong style="font-size:0.92rem;">Run Summary: ${total} Solved</strong>
                    ${isNewPb ? '<span class="pill-badge is-complete">★ NEW PERSONAL BEST</span>' : ''}
                    ${slowestOp ? `<span class="pill-badge">Slowest Op: ${slowestOp} (${(slowestAvg / 1000).toFixed(2)}s)</span>` : ''}
                </div>
                <button type="button" class="btn-action-pill highlight" id="zm-retry-btn">Run Again</button>
            </div>
            <div class="zm-stats-quad">
                <div class="zm-stat-box">
                    <span class="zm-hud-k">RATE</span>
                    <strong class="font-mono">${qpm.toFixed(1)} QPM</strong>
                </div>
                <div class="zm-stat-box">
                    <span class="zm-hud-k">CLEAN ACCURACY</span>
                    <strong class="font-mono">${acc}%</strong>
                </div>
                <div class="zm-stat-box">
                    <span class="zm-hud-k">MEDIAN TIME</span>
                    <strong class="font-mono">${(medianMs / 1000).toFixed(2)}s</strong>
                </div>
                <div class="zm-stat-box">
                    <span class="zm-hud-k">AVERAGE TIME</span>
                    <strong class="font-mono">${(avgMs / 1000).toFixed(2)}s</strong>
                </div>
            </div>
            ${opRowsHtml ? `<div class="zm-op-breakdown">${opRowsHtml}</div>` : ''}
            ${
                slowestThree.length > 0
                    ? `
                <div class="zm-slowest-box">
                    <span class="zm-hud-k">SLOWEST PROBLEMS TO DRILL</span>
                    <div class="zm-slowest-list">
                        ${slowestThree
                            .map(
                                item =>
                                    `<span class="zm-slow-pill font-mono">${escapeHtml(item.prompt)} <strong>${item.answer}</strong> <small>(${(item.elapsedMs / 1000).toFixed(2)}s)</small></span>`
                            )
                            .join('')}
                    </div>
                </div>
            `
                    : ''
            }
        `;

        resultsView.classList.remove('is-hidden');
        resultsView.querySelector<HTMLButtonElement>('#zm-retry-btn')?.addEventListener('click', () => {
            startRun();
        });
    }

    function finishRun(completedNormally: boolean): void {
        isRunning = false;
        window.clearInterval(timerId);
        activeView?.classList.add('is-hidden');
        idleView?.classList.remove('is-hidden');

        if (!completedNormally) {
            refreshIdleLabels();
            return;
        }

        const score = solved.length;
        const qpm = (score / cfg.durationSec) * 60;
        const state = callbacks.getState();
        const prevPb = state.pbs.zetamacByPreset[cfg.preset] ?? 0;
        const isNewPb = score > prevPb;
        if (isNewPb) {
            state.pbs.zetamacByPreset[cfg.preset] = score;
            callbacks.persist();
        }

        refreshIdleLabels();
        renderResults(isNewPb);
        callbacks.onModuleComplete('zetamac', score, `${score} pts (${qpm.toFixed(1)} QPM)`, isNewPb);
    }

    function startRun(): void {
        syncConfigFromInputs();
        if (isRunning) window.clearInterval(timerId);

        isRunning = true;
        solved = [];
        currentStreak = 0;
        startTimestamp = performance.now();

        resultsView?.classList.add('is-hidden');
        idleView?.classList.add('is-hidden');
        activeView?.classList.remove('is-hidden');

        callbacks.onModuleStart('zetamac');
        spawnNextQuestion();
        updateLiveHud(0);

        timerId = window.setInterval(() => {
            const elapsed = performance.now() - startTimestamp;
            if (elapsed >= cfg.durationSec * 1000) {
                updateLiveHud(cfg.durationSec * 1000);
                finishRun(true);
            } else {
                updateLiveHud(elapsed);
            }
        }, 100);
    }

    function setRangesDrawerOpen(open: boolean): void {
        rangesOpen = open;
        customPanel?.classList.toggle('is-hidden', !rangesOpen);
        if (toggleRangesBtn) {
            toggleRangesBtn.textContent = rangesOpen ? 'Hide Ranges ▴' : 'Show Ranges ▾';
        }
    }

    toggleRangesBtn?.addEventListener('click', () => {
        setRangesDrawerOpen(!rangesOpen);
    });

    presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (isRunning) finishRun(false);
            const nextPreset = btn.getAttribute('data-preset') as PresetId | null;
            if (!nextPreset) return;

            presetBtns.forEach(b => {
                b.classList.remove('active');
            });
            btn.classList.add('active');
            cfg.preset = nextPreset;

            if (nextPreset === 'custom') {
                setRangesDrawerOpen(true);
                syncConfigFromInputs();
            } else {
                cfg = { preset: nextPreset, ...PRESETS[nextPreset] };
                syncInputsFromConfig();
            }
            refreshIdleLabels();
        });
    });

    [
        opAddEl,
        opSubEl,
        opMulEl,
        opDivEl,
        addMinAEl,
        addMaxAEl,
        addMinBEl,
        addMaxBEl,
        mulMinAEl,
        mulMaxAEl,
        mulMinBEl,
        mulMaxBEl,
        durationSelect
    ].forEach(el => {
        el?.addEventListener('change', () => {
            cfg.preset = 'custom';
            presetBtns.forEach(b => {
                b.classList.toggle('active', b.getAttribute('data-preset') === 'custom');
            });
            syncConfigFromInputs();
            refreshIdleLabels();
        });
    });

    startBtn?.addEventListener('click', startRun);
    abortBtn?.addEventListener('click', () => {
        finishRun(false);
    });

    answerInput?.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key === 'Backspace' || e.key === 'Delete') {
            qHadMistake = true;
            currentStreak = 0;
        } else if (e.key === 'Escape') {
            finishRun(false);
        }
    });

    answerInput?.addEventListener('input', () => {
        if (!isRunning || !currentQ) return;
        const val = answerInput.value.replace(/[^0-9-]/g, '');
        if (val !== answerInput.value) {
            answerInput.value = val;
        }
        const expectedStr = String(currentQ.answer);

        if (val === expectedStr) {
            const elapsedMs = performance.now() - qStartTimestamp;
            solved.push({
                op: currentQ.op,
                prompt: currentQ.prompt,
                answer: currentQ.answer,
                elapsedMs,
                clean: !qHadMistake
            });
            currentStreak = qHadMistake ? 1 : currentStreak + 1;
            arenaEl?.classList.remove('zm-flash-ok');
            arenaEl?.getBoundingClientRect();
            arenaEl?.classList.add('zm-flash-ok');

            spawnNextQuestion();
            updateLiveHud(performance.now() - startTimestamp);
        } else if (val.length >= expectedStr.length && !expectedStr.startsWith(val)) {
            qHadMistake = true;
            currentStreak = 0;
        }
    });

    syncInputsFromConfig();
    refreshIdleLabels();

    return {
        focusInput: (): void => {
            if (isRunning) {
                answerInput?.focus({ preventScroll: true });
            } else {
                startBtn?.focus({ preventScroll: true });
            }
        },
        start: (): void => {
            if (!isRunning) startRun();
        },
        isActive: (): boolean => isRunning,
        stop: (): void => {
            if (isRunning) finishRun(false);
        }
    };
}
