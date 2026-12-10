import type { ModuleCallbacks } from '../../types';
import { getReactionGuideHtml } from './reactionGuide';

type ReactionMode = 'simple' | 'choice' | 'gonogo';
type PadPhase = 'idle' | 'waiting' | 'go' | 'nogo' | 'cooldown';
type ChoiceSide = 'left' | 'right';

const TRIAL_COUNTS: Record<ReactionMode, number> = {
    simple: 5,
    choice: 8,
    gonogo: 10
};

function computeMedian(values: number[]): number {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    if (sorted.length % 2 === 0) {
        return Math.round(((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2);
    }
    return Math.round(sorted[mid] as number);
}

function computeSpread(values: number[]): number {
    if (values.length < 2) return 0;
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
    return Math.round(Math.sqrt(variance));
}

export function mountReaction(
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
    guideMount.innerHTML = getReactionGuideHtml();

    let mode: ReactionMode = 'simple';
    let isRunning = false;
    let phase: PadPhase = 'idle';
    let trialIdx = 0;
    let totalTrials = TRIAL_COUNTS.simple;

    let stimulusShownAt = 0;
    let expectedSide: ChoiceSide = 'left';
    let rts: number[] = [];
    let falseStarts = 0;
    let wrongHits = 0;
    let lapses = 0;
    let nogoHeldCount = 0;
    let nogoTotalCount = 0;

    let waitTimer: number | undefined;
    let nextTimer: number | undefined;
    let nogoTimer: number | undefined;
    let rafId: number | undefined;

    container.innerHTML = `
        <div class="rx-shell">
            <div class="zm-toolbar">
                <div class="rx-mode-pills" id="rx-modes">
                    <button type="button" class="preset-chip-btn active" data-rx-mode="simple">Simple PVT (5)</button>
                    <button type="button" class="preset-chip-btn" data-rx-mode="choice">Choice L/R (8)</button>
                    <button type="button" class="preset-chip-btn" data-rx-mode="gonogo">Go / No-Go (10)</button>
                </div>
                <div class="zm-live-pb" id="rx-pb">Best Simple: --</div>
            </div>

            <div class="zm-hud-bar">
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">TRIAL</span>
                    <span class="zm-hud-v font-mono" id="rx-trial">0 / 5</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">LAST RT</span>
                    <span class="zm-hud-v font-mono" id="rx-last">-- ms</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">MEDIAN</span>
                    <span class="zm-hud-v font-mono" id="rx-median">-- ms</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">FALSE / MISS</span>
                    <span class="zm-hud-v font-mono" id="rx-errors">0</span>
                </div>
            </div>

            <div class="rx-arena" id="rx-arena">
                <!-- IDLE VIEW -->
                <div class="rx-idle-view" id="rx-idle-view">
                    <p class="zm-idle-copy" id="rx-mode-desc">
                        Wait for the pad to flash green, then tap immediately or press <kbd>Space</kbd>. Measures
                        median speed, spread &amp; attention lapses.
                    </p>
                    <button type="button" class="btn-action-primary" id="rx-start-btn">
                        Start Simple PVT (5 Trials)
                    </button>
                </div>

                <!-- PLAY VIEW -->
                <div class="rx-play-view is-hidden" id="rx-play-view">
                    <!-- Single Pad (Simple & Go/No-Go) -->
                    <button type="button" class="rx-pad rx-state-wait" id="rx-single-pad">
                        <span class="rx-pad-title" id="rx-pad-title">WAIT FOR GREEN...</span>
                        <span class="rx-pad-sub font-mono" id="rx-pad-sub">Press Space or Click on signal</span>
                    </button>

                    <!-- Choice Dual Pads -->
                    <div class="rx-choice-wrap is-hidden" id="rx-choice-wrap">
                        <button type="button" class="rx-choice-pad" id="rx-left-pad" data-rx-side="left">
                            <span class="rx-choice-arrow">← LEFT</span>
                            <kbd>F</kbd>
                        </button>
                        <button type="button" class="rx-choice-pad" id="rx-right-pad" data-rx-side="right">
                            <span class="rx-choice-arrow">RIGHT →</span>
                            <kbd>J</kbd>
                        </button>
                    </div>

                    <div class="rx-play-footer">
                        <span class="ff-feedback font-mono" id="rx-feedback"></span>
                        <button type="button" class="btn-action-pill" id="rx-abort-btn">Reset Run (Esc)</button>
                    </div>
                </div>
            </div>

            <div class="zm-results-panel is-hidden" id="rx-results-view"></div>
        </div>
    `;

    const modeBtns = container.querySelectorAll<HTMLButtonElement>('[data-rx-mode]');
    const pbEl = container.querySelector<HTMLElement>('#rx-pb');
    const trialEl = container.querySelector<HTMLElement>('#rx-trial');
    const lastEl = container.querySelector<HTMLElement>('#rx-last');
    const medianEl = container.querySelector<HTMLElement>('#rx-median');
    const errorsEl = container.querySelector<HTMLElement>('#rx-errors');

    const idleView = container.querySelector<HTMLElement>('#rx-idle-view');
    const playView = container.querySelector<HTMLElement>('#rx-play-view');
    const resultsView = container.querySelector<HTMLElement>('#rx-results-view');
    const modeDescEl = container.querySelector<HTMLElement>('#rx-mode-desc');

    const singlePad = container.querySelector<HTMLButtonElement>('#rx-single-pad');
    const padTitleEl = container.querySelector<HTMLElement>('#rx-pad-title');
    const padSubEl = container.querySelector<HTMLElement>('#rx-pad-sub');
    const choiceWrap = container.querySelector<HTMLElement>('#rx-choice-wrap');
    const leftPad = container.querySelector<HTMLButtonElement>('#rx-left-pad');
    const rightPad = container.querySelector<HTMLButtonElement>('#rx-right-pad');

    const feedbackEl = container.querySelector<HTMLElement>('#rx-feedback');
    const startBtn = container.querySelector<HTMLButtonElement>('#rx-start-btn');
    const abortBtn = container.querySelector<HTMLButtonElement>('#rx-abort-btn');

    function clearTimers(): void {
        window.clearTimeout(waitTimer);
        window.clearTimeout(nextTimer);
        window.clearTimeout(nogoTimer);
        if (rafId !== undefined) {
            window.cancelAnimationFrame(rafId);
            rafId = undefined;
        }
    }

    function refreshPb(): void {
        const best = callbacks.getState().pbs.reactionBestMedianMs;
        if (pbEl) {
            pbEl.textContent = best !== null ? `Best Simple: ${best} ms` : 'Best Simple: --';
        }
    }

    function updateHud(): void {
        if (trialEl) trialEl.textContent = `${trialIdx} / ${totalTrials}`;
        if (lastEl) {
            const lastRt = rts.length > 0 ? rts[rts.length - 1] : null;
            lastEl.textContent = lastRt !== null ? `${lastRt} ms` : '-- ms';
        }
        if (medianEl) {
            medianEl.textContent = rts.length > 0 ? `${computeMedian(rts)} ms` : '-- ms';
        }
        if (errorsEl) errorsEl.textContent = String(falseStarts + wrongHits);
    }

    function setPadVisual(stateClass: string, title: string, sub: string): void {
        if (singlePad) {
            singlePad.className = `rx-pad ${stateClass}`;
        }
        if (padTitleEl) padTitleEl.textContent = title;
        if (padSubEl) padSubEl.textContent = sub;
    }

    function resetChoicePads(): void {
        leftPad?.classList.remove('is-target', 'is-wrong');
        rightPad?.classList.remove('is-target', 'is-wrong');
    }

    function getReadinessVerdict(medianMs: number, spreadMs: number, errCount: number): string {
        if (mode === 'simple') {
            if (medianMs <= 195 && spreadMs <= 25 && errCount === 0 && lapses === 0) {
                return 'Peak CNS Alertness (Fast + Tight Spread)';
            }
            if (medianMs <= 245 && lapses === 0) {
                return 'Solid Baseline Readiness';
            }
            return 'Mild Drift / Fatigue Detected';
        }
        if (errCount === 0 && medianMs <= 340) return 'Sharp Executive Control';
        if (errCount <= 1) return 'Steady Vigilance';
        return 'High Impulse Error Rate — Slow Down Slightly';
    }

    function finishSession(completedNormally: boolean): void {
        isRunning = false;
        phase = 'idle';
        clearTimers();
        playView?.classList.add('is-hidden');
        idleView?.classList.remove('is-hidden');

        if (!completedNormally) {
            resultsView?.classList.add('is-hidden');
            trialIdx = 0;
            rts = [];
            falseStarts = 0;
            wrongHits = 0;
            updateHud();
            return;
        }

        const hasValidRts = rts.length > 0;
        const medianMs = hasValidRts ? computeMedian(rts) : 0;
        const meanMs = hasValidRts ? Math.round(rts.reduce((a, b) => a + b, 0) / rts.length) : 0;
        const spreadMs = computeSpread(rts);
        const totalErrors = falseStarts + wrongHits;

        const state = callbacks.getState();
        const prevBest = state.pbs.reactionBestMedianMs;
        const qualifiedSimple = mode === 'simple' && rts.length >= 3;
        const isNewPb = qualifiedSimple && (prevBest === null || medianMs < prevBest);
        if (isNewPb) {
            state.pbs.reactionBestMedianMs = medianMs;
            callbacks.persist();
        }
        refreshPb();

        const verdict = getReadinessVerdict(medianMs, spreadMs, totalErrors);
        const modeLabel = mode === 'simple' ? 'Simple' : mode === 'choice' ? 'Choice' : 'Go/No-Go';

        if (resultsView) {
            resultsView.innerHTML = `
                <div class="zm-results-header">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong style="font-size:0.92rem;">Median RT: ${medianMs} ms (${verdict})</strong>
                        ${isNewPb ? '<span class="pill-badge is-complete">★ NEW SIMPLE PB</span>' : ''}
                    </div>
                    <button type="button" class="btn-action-pill highlight" id="rx-retry-btn">Run Again</button>
                </div>
                <div class="zm-stats-quad">
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">MEAN RT</span>
                        <strong class="font-mono">${meanMs} ms</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">SPREAD (SD)</span>
                        <strong class="font-mono">±${spreadMs} ms</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">LAPSES (&gt;350ms)</span>
                        <strong class="font-mono">${lapses}</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">${mode === 'gonogo' ? 'NO-GO HOLDS' : 'FALSE / WRONG'}</span>
                        <strong class="font-mono">${mode === 'gonogo' ? `${nogoHeldCount}/${nogoTotalCount}` : totalErrors}</strong>
                    </div>
                </div>
            `;
            resultsView.classList.remove('is-hidden');
            resultsView.querySelector<HTMLButtonElement>('#rx-retry-btn')?.addEventListener('click', startSession);
        }

        callbacks.onModuleComplete('reaction', medianMs, `${medianMs}ms (${modeLabel})`, isNewPb);
    }

    function scheduleNextTrial(): void {
        singlePad?.blur();
        if (!isRunning) return;
        if (trialIdx >= totalTrials) {
            finishSession(true);
            return;
        }

        phase = 'waiting';
        resetChoicePads();

        if (mode === 'choice') {
            singlePad?.classList.add('is-hidden');
            choiceWrap?.classList.remove('is-hidden');
            if (feedbackEl) {
                feedbackEl.textContent = 'Wait for side highlight...';
                feedbackEl.className = 'ff-feedback font-mono';
            }
        } else {
            choiceWrap?.classList.add('is-hidden');
            singlePad?.classList.remove('is-hidden');
            setPadVisual(
                'rx-state-wait',
                'WAIT FOR GREEN...',
                mode === 'gonogo' ? 'Press Space on GREEN only — hold on RED!' : 'Click or press Space on green'
            );
        }

        const delayMs = 1350 + Math.floor(Math.random() * 2500);
        waitTimer = window.setTimeout(() => {
            if (!isRunning) return;
            rafId = window.requestAnimationFrame(() => {
                if (!isRunning) return;
                stimulusShownAt = performance.now();

                if (mode === 'choice') {
                    phase = 'go';
                    expectedSide = Math.random() < 0.5 ? 'left' : 'right';
                    if (expectedSide === 'left') {
                        leftPad?.classList.add('is-target');
                    } else {
                        rightPad?.classList.add('is-target');
                    }
                    if (feedbackEl) feedbackEl.textContent = 'NOW!';
                    return;
                }

                if (mode === 'gonogo' && Math.random() < 0.32) {
                    phase = 'nogo';
                    nogoTotalCount += 1;
                    setPadVisual('rx-state-nogo', 'NO-GO! HOLD!', 'Do NOT press for 1 second');
                    nogoTimer = window.setTimeout(() => {
                        if (!isRunning || phase !== 'nogo') return;
                        phase = 'cooldown';
                        trialIdx += 1;
                        nogoHeldCount += 1;
                        setPadVisual('rx-state-done', '✓ GOOD HOLD!', 'Inhibition successful');
                        if (feedbackEl) {
                            feedbackEl.textContent = '✓ Held impulse cleanly';
                            feedbackEl.className = 'ff-feedback font-mono text-mint';
                        }
                        updateHud();
                        nextTimer = window.setTimeout(scheduleNextTrial, 650);
                    }, 1050);
                    return;
                }

                phase = 'go';
                setPadVisual('rx-state-go', 'GO! TAP NOW!', 'Space / PointerDown');
            });
        }, delayMs);
    }

    function handleSingleAction(): void {
        if (!isRunning || mode === 'choice') return;

        if (phase === 'waiting') {
            window.clearTimeout(waitTimer);
            phase = 'cooldown';
            falseStarts += 1;
            setPadVisual('rx-state-false', 'TOO EARLY!', 'Wait for the green signal');
            if (feedbackEl) {
                feedbackEl.textContent = '✕ False start — resetting trial';
                feedbackEl.className = 'ff-feedback font-mono text-rose';
            }
            updateHud();
            nextTimer = window.setTimeout(scheduleNextTrial, 900);
            return;
        }

        if (phase === 'nogo') {
            window.clearTimeout(nogoTimer);
            phase = 'cooldown';
            trialIdx += 1;
            wrongHits += 1;
            setPadVisual('rx-state-false', '✕ PRESSED ON NO-GO!', 'Hold impulse when red flashes');
            if (feedbackEl) {
                feedbackEl.textContent = '✕ False alarm on No-Go';
                feedbackEl.className = 'ff-feedback font-mono text-rose';
            }
            updateHud();
            nextTimer = window.setTimeout(scheduleNextTrial, 900);
            return;
        }

        if (phase === 'go') {
            const rtMs = Math.round(performance.now() - stimulusShownAt);
            if (rtMs < 95) {
                phase = 'cooldown';
                falseStarts += 1;
                setPadVisual('rx-state-false', 'ANTICIPATED (<95 ms)', 'React after seeing the flash');
                updateHud();
                nextTimer = window.setTimeout(scheduleNextTrial, 900);
                return;
            }

            phase = 'cooldown';
            trialIdx += 1;
            rts.push(rtMs);
            if (rtMs > 350) lapses += 1;

            setPadVisual('rx-state-done', `${rtMs} ms`, trialIdx < totalTrials ? 'Get ready for next...' : 'Complete!');
            if (feedbackEl) {
                feedbackEl.textContent = `✓ ${rtMs} ms`;
                feedbackEl.className = 'ff-feedback font-mono text-mint';
            }
            updateHud();
            nextTimer = window.setTimeout(scheduleNextTrial, 720);
        }
    }

    function handleChoiceAction(side: ChoiceSide): void {
        if (!isRunning || mode !== 'choice') return;

        if (phase === 'waiting') {
            window.clearTimeout(waitTimer);
            phase = 'cooldown';
            falseStarts += 1;
            if (feedbackEl) {
                feedbackEl.textContent = '✕ Too early! Wait for highlight';
                feedbackEl.className = 'ff-feedback font-mono text-rose';
            }
            updateHud();
            nextTimer = window.setTimeout(scheduleNextTrial, 900);
            return;
        }

        if (phase === 'go') {
            const rtMs = Math.round(performance.now() - stimulusShownAt);
            phase = 'cooldown';
            trialIdx += 1;
            resetChoicePads();

            if (side === expectedSide) {
                rts.push(rtMs);
                if (rtMs > 480) lapses += 1;
                if (feedbackEl) {
                    feedbackEl.textContent = `✓ ${side.toUpperCase()} · ${rtMs} ms`;
                    feedbackEl.className = 'ff-feedback font-mono text-mint';
                }
            } else {
                wrongHits += 1;
                if (side === 'left') leftPad?.classList.add('is-wrong');
                else rightPad?.classList.add('is-wrong');
                if (feedbackEl) {
                    feedbackEl.textContent = `✕ Wrong side (expected ${expectedSide.toUpperCase()})`;
                    feedbackEl.className = 'ff-feedback font-mono text-rose';
                }
            }

            updateHud();
            nextTimer = window.setTimeout(scheduleNextTrial, 700);
        }
    }

    function startSession(): void {
        clearTimers();
        startBtn?.blur();
        isRunning = true;
        trialIdx = 0;
        totalTrials = TRIAL_COUNTS[mode];
        rts = [];
        falseStarts = 0;
        wrongHits = 0;
        lapses = 0;
        nogoHeldCount = 0;
        nogoTotalCount = 0;

        if (feedbackEl) feedbackEl.textContent = '';
        resultsView?.classList.add('is-hidden');
        idleView?.classList.add('is-hidden');
        playView?.classList.remove('is-hidden');

        updateHud();
        callbacks.onModuleStart('reaction');
        scheduleNextTrial();
    }

    function syncModeUi(): void {
        totalTrials = TRIAL_COUNTS[mode];
        if (!isRunning && trialEl) {
            trialEl.textContent = `0 / ${totalTrials}`;
        }
        if (startBtn) {
            const name = mode === 'simple' ? 'Simple PVT' : mode === 'choice' ? 'Choice RT' : 'Go / No-Go';
            startBtn.textContent = `Start ${name} (${totalTrials} Trials)`;
        }
        if (modeDescEl) {
            if (mode === 'simple') {
                modeDescEl.innerHTML =
                    'Wait for the pad to flash green, then tap immediately or press <kbd>Space</kbd>. Measures median speed, spread &amp; lapses.';
            } else if (mode === 'choice') {
                modeDescEl.innerHTML =
                    'Press <kbd>F</kbd> (Left) or <kbd>J</kbd> (Right) — or tap the highlighted pad — to test central decision speed.';
            } else {
                modeDescEl.innerHTML =
                    'Tap <kbd>Space</kbd> on <strong>GREEN (GO)</strong>, but hold completely still if <strong>RED (NO-GO)</strong> flashes!';
            }
        }
    }

    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (isRunning) finishSession(false);
            const next = btn.getAttribute('data-rx-mode') as ReactionMode | null;
            if (!next) return;
            mode = next;
            modeBtns.forEach(b => {
                b.classList.toggle('active', b === btn);
            });
            syncModeUi();
        });
    });

    singlePad?.addEventListener('pointerdown', (e: PointerEvent) => {
        e.preventDefault();
        handleSingleAction();
    });

    leftPad?.addEventListener('pointerdown', (e: PointerEvent) => {
        e.preventDefault();
        handleChoiceAction('left');
    });

    rightPad?.addEventListener('pointerdown', (e: PointerEvent) => {
        e.preventDefault();
        handleChoiceAction('right');
    });

    startBtn?.addEventListener('click', startSession);
    abortBtn?.addEventListener('click', () => {
        finishSession(false);
    });

    refreshPb();
    syncModeUi();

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
                finishSession(false);
                return true;
            }
            if (mode === 'choice') {
                const lower = key.toLowerCase();
                if (lower === 'f' || key === 'ArrowLeft') {
                    handleChoiceAction('left');
                    return true;
                }
                if (lower === 'j' || key === 'ArrowRight') {
                    handleChoiceAction('right');
                    return true;
                }
                return false;
            }
            if (key === ' ') {
                handleSingleAction();
                return true;
            }
            return false;
        },
        stop: (): void => {
            if (isRunning) finishSession(false);
        }
    };
}
