import type { ModuleCallbacks } from '../../types';
import { getStroopGuideHtml } from './stroopGuide';

type StroopMode = 'classic' | 'switch' | 'strict';
type ColorId = 'red' | 'blue' | 'green' | 'yellow';
type RuleType = 'ink' | 'word';

interface ColorOption {
    id: ColorId;
    label: string;
    keyNum: string;
    cssClass: string;
}

interface StroopTrial {
    wordId: ColorId;
    wordLabel: string;
    inkId: ColorId;
    inkClass: string;
    rule: RuleType;
    isCongruent: boolean;
    isSwitchTrial: boolean;
    shownAt: number;
}

interface TrialOutcome {
    correct: boolean;
    rtMs: number;
    isCongruent: boolean;
    isSwitchTrial: boolean;
}

const COLORS: ColorOption[] = [
    { id: 'red', label: 'RED', keyNum: '1', cssClass: 'st-color-red' },
    { id: 'blue', label: 'BLUE', keyNum: '2', cssClass: 'st-color-blue' },
    { id: 'green', label: 'GREEN', keyNum: '3', cssClass: 'st-color-green' },
    { id: 'yellow', label: 'YELLOW', keyNum: '4', cssClass: 'st-color-yellow' }
];

const DURATION_SEC = 45;

export function mountStroop(
    container: HTMLElement,
    guideMount: HTMLElement,
    callbacks: ModuleCallbacks
): {
    focusStart: () => void;
    start: () => void;
    isActive: () => boolean;
    handleKey: (key: string) => boolean;
    stop: () => void;
} {
    guideMount.innerHTML = getStroopGuideHtml();

    let mode: StroopMode = 'classic';
    let isRunning = false;
    let timerId: number | undefined;
    let lockoutTimer: number | undefined;
    let isLockedOut = false;
    let startedAt = 0;

    let netScore = 0;
    let streak = 0;
    let bestStreak = 0;
    let prevRule: RuleType = 'ink';
    let currentTrial: StroopTrial | null = null;
    let outcomes: TrialOutcome[] = [];

    container.innerHTML = `
        <div class="st-shell">
            <div class="zm-toolbar">
                <div class="st-mode-pills" id="st-modes">
                    <button type="button" class="preset-chip-btn active" data-st-mode="classic">Classic Ink (45s)</button>
                    <button type="button" class="preset-chip-btn" data-st-mode="switch">Task Switch (45s)</button>
                    <button type="button" class="preset-chip-btn" data-st-mode="strict">Strict -2 Penalty (45s)</button>
                </div>
                <div class="zm-live-pb" id="st-pb">Best Score: --</div>
            </div>

            <div class="zm-hud-bar">
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">TIME</span>
                    <span class="zm-hud-v font-mono" id="st-time-left">${DURATION_SEC}s</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">NET SCORE</span>
                    <span class="zm-hud-v font-mono" id="st-score">0</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">STREAK</span>
                    <span class="zm-hud-v font-mono" id="st-streak">0</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">AVG RT</span>
                    <span class="zm-hud-v font-mono" id="st-avg-rt">-- ms</span>
                </div>
            </div>

            <div class="st-arena" id="st-arena">
                <div class="st-idle-view" id="st-idle-view">
                    <p class="zm-idle-copy" id="st-mode-desc">
                        Click or press <kbd>1</kbd>–<kbd>4</kbd> for the <strong>INK COLOR</strong> of the word —
                        ignore what the word spells!
                    </p>
                    <button type="button" class="btn-action-primary" id="st-start-btn">
                        Start Stroop Rush (${DURATION_SEC}s)
                    </button>
                </div>

                <div class="st-play-view is-hidden" id="st-play-view">
                    <div class="st-rule-banner font-mono" id="st-rule-banner">MATCH INK COLOR</div>
                    <div class="st-stimulus-word" id="st-stimulus-word">BLUE</div>

                    <div class="st-choices-grid" id="st-choices-grid">
                        ${COLORS.map(
                            c => `
                            <button type="button" class="st-choice-btn" data-st-color="${c.id}">
                                <span class="st-swatch ${c.cssClass}"></span>
                                <span class="st-choice-label">${c.label}</span>
                                <kbd>${c.keyNum}</kbd>
                            </button>
                        `
                        ).join('')}
                    </div>

                    <div class="st-play-footer">
                        <span class="ff-feedback font-mono" id="st-feedback"></span>
                        <button type="button" class="btn-action-pill" id="st-abort-btn">Reset Run (Esc)</button>
                    </div>
                </div>
            </div>

            <div class="zm-results-panel is-hidden" id="st-results-view"></div>
        </div>
    `;

    const modeBtns = container.querySelectorAll<HTMLButtonElement>('[data-st-mode]');
    const pbEl = container.querySelector<HTMLElement>('#st-pb');
    const timeEl = container.querySelector<HTMLElement>('#st-time-left');
    const scoreEl = container.querySelector<HTMLElement>('#st-score');
    const streakEl = container.querySelector<HTMLElement>('#st-streak');
    const avgRtEl = container.querySelector<HTMLElement>('#st-avg-rt');

    const arenaEl = container.querySelector<HTMLElement>('#st-arena');
    const idleView = container.querySelector<HTMLElement>('#st-idle-view');
    const playView = container.querySelector<HTMLElement>('#st-play-view');
    const resultsView = container.querySelector<HTMLElement>('#st-results-view');
    const modeDescEl = container.querySelector<HTMLElement>('#st-mode-desc');

    const ruleBannerEl = container.querySelector<HTMLElement>('#st-rule-banner');
    const wordEl = container.querySelector<HTMLElement>('#st-stimulus-word');
    const feedbackEl = container.querySelector<HTMLElement>('#st-feedback');
    const choiceBtns = container.querySelectorAll<HTMLButtonElement>('[data-st-color]');
    const startBtn = container.querySelector<HTMLButtonElement>('#st-start-btn');
    const abortBtn = container.querySelector<HTMLButtonElement>('#st-abort-btn');

    function refreshPb(): void {
        const best = callbacks.getState().pbs.stroopBest;
        if (pbEl) {
            pbEl.textContent = best > 0 ? `Best Score: ${best}` : 'Best Score: --';
        }
    }

    function pickRandomColor(excludeId?: ColorId): ColorOption {
        const pool = excludeId ? COLORS.filter(c => c.id !== excludeId) : COLORS;
        return pool[Math.floor(Math.random() * pool.length)] as ColorOption;
    }

    function updateLiveHud(remainingSec: number): void {
        if (timeEl) {
            timeEl.textContent = `${remainingSec}s`;
            timeEl.classList.toggle('text-rose', remainingSec <= 8 && isRunning);
        }
        if (scoreEl) scoreEl.textContent = String(netScore);
        if (streakEl) streakEl.textContent = String(streak);

        const correctList = outcomes.filter(o => o.correct);
        if (avgRtEl) {
            if (correctList.length > 0) {
                const avg = Math.round(correctList.reduce((sum, o) => sum + o.rtMs, 0) / correctList.length);
                avgRtEl.textContent = `${avg} ms`;
            } else {
                avgRtEl.textContent = '-- ms';
            }
        }
    }

    function spawnTrial(): void {
        const wordOpt = pickRandomColor();
        // ~75% incongruent trials to maximize Stroop interference load
        const makeCongruent = Math.random() < 0.25;
        const inkOpt = makeCongruent ? wordOpt : pickRandomColor(wordOpt.id);

        let rule: RuleType = 'ink';
        let isSwitchTrial = false;

        if (mode === 'switch') {
            if (outcomes.length > 0 && Math.random() < 0.42) {
                rule = prevRule === 'ink' ? 'word' : 'ink';
                isSwitchTrial = true;
            } else {
                rule = prevRule;
            }
            prevRule = rule;
        }

        currentTrial = {
            wordId: wordOpt.id,
            wordLabel: wordOpt.label,
            inkId: inkOpt.id,
            inkClass: inkOpt.cssClass,
            rule,
            isCongruent: wordOpt.id === inkOpt.id,
            isSwitchTrial,
            shownAt: performance.now()
        };

        if (ruleBannerEl) {
            ruleBannerEl.textContent = rule === 'ink' ? 'RULE: MATCH INK COLOR' : 'RULE: MATCH WRITTEN WORD';
            ruleBannerEl.classList.toggle('is-word-rule', rule === 'word');
        }

        if (wordEl) {
            wordEl.textContent = currentTrial.wordLabel;
            wordEl.className = `st-stimulus-word ${currentTrial.inkClass}`;
        }
    }

    function renderResults(isNewPb: boolean): void {
        if (!resultsView) return;
        const total = outcomes.length;
        const correctList = outcomes.filter(o => o.correct);
        const accPct = total > 0 ? Math.round((correctList.length / total) * 100) : 0;

        const avgRt =
            correctList.length > 0
                ? Math.round(correctList.reduce((sum, o) => sum + o.rtMs, 0) / correctList.length)
                : 0;

        const congRts = correctList.filter(o => o.isCongruent).map(o => o.rtMs);
        const incongRts = correctList.filter(o => !o.isCongruent).map(o => o.rtMs);
        const congAvg = congRts.length > 0 ? Math.round(congRts.reduce((a, b) => a + b, 0) / congRts.length) : null;
        const incongAvg =
            incongRts.length > 0 ? Math.round(incongRts.reduce((a, b) => a + b, 0) / incongRts.length) : null;
        const interferenceMs = congAvg !== null && incongAvg !== null ? incongAvg - congAvg : null;

        const switchRts = correctList.filter(o => o.isSwitchTrial).map(o => o.rtMs);
        const switchAvg =
            switchRts.length > 0 ? Math.round(switchRts.reduce((a, b) => a + b, 0) / switchRts.length) : null;

        resultsView.innerHTML = `
            <div class="zm-results-header">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <strong style="font-size:0.92rem;">Net Score: ${netScore} (${correctList.length}/${total} correct)</strong>
                    ${isNewPb ? '<span class="pill-badge is-complete">★ NEW PERSONAL BEST</span>' : ''}
                </div>
                <button type="button" class="btn-action-pill highlight" id="st-retry-btn">Run Again</button>
            </div>
            <div class="zm-stats-quad">
                <div class="zm-stat-box">
                    <span class="zm-hud-k">ACCURACY</span>
                    <strong class="font-mono">${accPct}%</strong>
                </div>
                <div class="zm-stat-box">
                    <span class="zm-hud-k">AVG SPEED</span>
                    <strong class="font-mono">${avgRt > 0 ? `${avgRt} ms` : '--'}</strong>
                </div>
                <div class="zm-stat-box">
                    <span class="zm-hud-k">INTERFERENCE COST</span>
                    <strong class="font-mono">${interferenceMs !== null ? `${interferenceMs >= 0 ? '+' : ''}${interferenceMs} ms` : '--'}</strong>
                </div>
                <div class="zm-stat-box">
                    <span class="zm-hud-k">${mode === 'switch' ? 'SWITCH TRIAL AVG' : 'PEAK STREAK'}</span>
                    <strong class="font-mono">${mode === 'switch' && switchAvg !== null ? `${switchAvg} ms` : `${bestStreak}`}</strong>
                </div>
            </div>
        `;

        resultsView.classList.remove('is-hidden');
        resultsView.querySelector<HTMLButtonElement>('#st-retry-btn')?.addEventListener('click', startSession);
    }

    function finishRun(completedNormally: boolean): void {
        isRunning = false;
        isLockedOut = false;
        window.clearInterval(timerId);
        window.clearTimeout(lockoutTimer);
        playView?.classList.add('is-hidden');
        idleView?.classList.remove('is-hidden');

        if (!completedNormally) {
            resultsView?.classList.add('is-hidden');
            netScore = 0;
            streak = 0;
            outcomes = [];
            updateLiveHud(DURATION_SEC);
            return;
        }

        const total = outcomes.length;
        const hits = outcomes.filter(o => o.correct).length;
        const accPct = total > 0 ? Math.round((hits / total) * 100) : 0;

        const state = callbacks.getState();
        const isNewPb = netScore > state.pbs.stroopBest;
        if (isNewPb) {
            state.pbs.stroopBest = netScore;
            callbacks.persist();
        }

        refreshPb();
        renderResults(isNewPb);
        callbacks.onModuleComplete('stroop', netScore, `${netScore} pts (${accPct}%)`, isNewPb);
    }

    function handleAnswer(pickedId: ColorId): void {
        if (!isRunning || isLockedOut || !currentTrial) return;

        const rtMs = Math.round(performance.now() - currentTrial.shownAt);
        const expectedId = currentTrial.rule === 'ink' ? currentTrial.inkId : currentTrial.wordId;
        const isCorrect = pickedId === expectedId;

        outcomes.push({
            correct: isCorrect,
            rtMs,
            isCongruent: currentTrial.isCongruent,
            isSwitchTrial: currentTrial.isSwitchTrial
        });

        if (isCorrect) {
            netScore += 1;
            streak += 1;
            bestStreak = Math.max(bestStreak, streak);

            if (feedbackEl) {
                feedbackEl.textContent = `✓ ${rtMs} ms`;
                feedbackEl.className = 'ff-feedback font-mono text-mint';
            }
            arenaEl?.classList.remove('zm-flash-ok');
            arenaEl?.getBoundingClientRect();
            arenaEl?.classList.add('zm-flash-ok');

            const remaining = Math.max(0, Math.ceil((DURATION_SEC * 1000 - (performance.now() - startedAt)) / 1000));
            updateLiveHud(remaining);
            spawnTrial();
        } else {
            streak = 0;
            const penalty = mode === 'strict' ? 2 : 1;
            netScore = Math.max(0, netScore - penalty);

            if (feedbackEl) {
                feedbackEl.textContent = `✕ −${penalty} (Expected ${expectedId.toUpperCase()})`;
                feedbackEl.className = 'ff-feedback font-mono text-rose';
            }

            const remaining = Math.max(0, Math.ceil((DURATION_SEC * 1000 - (performance.now() - startedAt)) / 1000));
            updateLiveHud(remaining);

            if (mode === 'strict') {
                isLockedOut = true;
                arenaEl?.classList.add('st-lockout');
                lockoutTimer = window.setTimeout(() => {
                    isLockedOut = false;
                    arenaEl?.classList.remove('st-lockout');
                    if (isRunning) spawnTrial();
                }, 420);
            } else {
                spawnTrial();
            }
        }
    }

    function startSession(): void {
        startBtn?.blur();
        window.clearInterval(timerId);
        window.clearTimeout(lockoutTimer);
        isRunning = true;
        isLockedOut = false;
        netScore = 0;
        streak = 0;
        bestStreak = 0;
        prevRule = 'ink';
        outcomes = [];
        startedAt = performance.now();

        if (feedbackEl) feedbackEl.textContent = '';
        resultsView?.classList.add('is-hidden');
        idleView?.classList.add('is-hidden');
        playView?.classList.remove('is-hidden');

        callbacks.onModuleStart('stroop');
        spawnTrial();
        updateLiveHud(DURATION_SEC);

        timerId = window.setInterval(() => {
            const elapsedMs = performance.now() - startedAt;
            const remaining = Math.max(0, Math.ceil((DURATION_SEC * 1000 - elapsedMs) / 1000));
            updateLiveHud(remaining);
            if (remaining <= 0) {
                finishRun(true);
            }
        }, 120);
    }

    function syncModeCopy(): void {
        if (!modeDescEl) return;
        if (mode === 'classic') {
            modeDescEl.innerHTML =
                'Click or press <kbd>1</kbd>–<kbd>4</kbd> for the <strong>INK COLOR</strong> of the word — ignore what the word spells!';
        } else if (mode === 'switch') {
            modeDescEl.innerHTML =
                'Rule flips between <strong>MATCH INK COLOR</strong> and <strong>MATCH WRITTEN WORD</strong> — adapt instantly!';
        } else {
            modeDescEl.innerHTML =
                'Strict Mode: Match <strong>INK COLOR</strong> with <strong>−2 point penalty</strong> and brief lockout on mistakes.';
        }
    }

    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (isRunning) finishRun(false);
            const selected = btn.getAttribute('data-st-mode') as StroopMode | null;
            if (!selected) return;
            mode = selected;
            modeBtns.forEach(b => {
                b.classList.toggle('active', b === btn);
            });
            syncModeCopy();
        });
    });

    choiceBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const color = btn.getAttribute('data-st-color') as ColorId | null;
            if (color) handleAnswer(color);
        });
    });

    startBtn?.addEventListener('click', startSession);
    abortBtn?.addEventListener('click', () => {
        finishRun(false);
    });

    refreshPb();
    updateLiveHud(DURATION_SEC);

    return {
        focusStart: (): void => {
            startBtn?.focus({ preventScroll: true });
        },
        start: (): void => {
            if (!isRunning) startSession();
        },
        isActive: (): boolean => isRunning,
        handleKey: (key: string): boolean => {
            if (!isRunning) return false;
            if (key === 'Escape') {
                finishRun(false);
                return true;
            }
            const match = COLORS.find(c => c.keyNum === key);
            if (match) {
                handleAnswer(match.id);
                return true;
            }
            return false;
        },
        stop: (): void => {
            if (isRunning) finishRun(false);
        }
    };
}
