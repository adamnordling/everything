import type { ModuleCallbacks } from '../../types';
import { getDualNBackGuideHtml } from './dualNBackGuide';

const LETTERS = ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T'] as const;
const TOTAL_STEPS = 16;

interface NBackStimulus {
    pos: number;
    letter: string;
}

export function mountDualNBack(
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
    guideMount.innerHTML = getDualNBackGuideHtml();

    let nLevel = callbacks.getState().pbs.dualNBackMaxN || 2;
    let isRunning = false;
    let stepTimer: number | undefined;
    let hideTimer: number | undefined;
    let sequence: NBackStimulus[] = [];
    let currentIdx = -1;

    let posMatchPressed = false;
    let letterMatchPressed = false;
    let posHits = 0;
    let posTargets = 0;
    let posFalseAlarms = 0;
    let letterHits = 0;
    let letterTargets = 0;
    let letterFalseAlarms = 0;
    let soundOn = false;

    container.innerHTML = `
        <div class="dnb-shell">
            <div class="zm-toolbar">
                <div class="dnb-controls-left">
                    <label class="dnb-n-label">
                        <span>Level:</span>
                        <select id="dnb-n-select" class="select-studio">
                            <option value="1">1-Back</option>
                            <option value="2" selected>2-Back</option>
                            <option value="3">3-Back</option>
                            <option value="4">4-Back</option>
                        </select>
                    </label>
                    <label class="feature-toggle-label">
                        <input type="checkbox" id="dnb-sound-toggle" class="task-check-custom" />
                        <span>Audio Voice</span>
                    </label>
                </div>
                <div class="zm-live-pb" id="dnb-pb">Best: 2-Back</div>
            </div>

            <div class="zm-hud-bar">
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">STEP</span>
                    <span class="zm-hud-v font-mono" id="dnb-step">0 / ${TOTAL_STEPS}</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">RULE</span>
                    <span class="zm-hud-v font-mono" id="dnb-rule-badge">${nLevel}-Back</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">POS HITS</span>
                    <span class="zm-hud-v font-mono" id="dnb-pos-score">0/0</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">LETTER HITS</span>
                    <span class="zm-hud-v font-mono" id="dnb-let-score">0/0</span>
                </div>
            </div>

            <div class="dnb-arena">
                <div class="dnb-stimulus-banner">
                    <span class="dnb-stim-label font-mono">STIMULUS LETTER:</span>
                    <span class="dnb-big-letter font-mono" id="dnb-letter">—</span>
                </div>

                <div class="dnb-grid" id="dnb-grid">
                    ${Array.from({ length: 9 })
                        .map((_, idx) => `<div class="dnb-cell" data-cell="${idx}"></div>`)
                        .join('')}
                </div>

                <div class="dnb-action-row">
                    <button type="button" class="btn-action-pill dnb-match-btn" id="dnb-pos-btn" disabled>
                        Position Match <kbd>←</kbd>
                    </button>
                    <button type="button" class="btn-action-primary" id="dnb-start-btn">Start ${nLevel}-Back</button>
                    <button type="button" class="btn-action-pill dnb-match-btn" id="dnb-let-btn" disabled>
                        Letter Match <kbd>→</kbd>
                    </button>
                </div>
                <div class="ff-feedback font-mono" id="dnb-status">
                    Compare the current square &amp; letter to <strong>${nLevel} steps ago</strong>. Press ← or → on a match.
                </div>
            </div>

            <div class="zm-results-panel is-hidden" id="dnb-results-view"></div>
        </div>
    `;

    const nSelect = container.querySelector<HTMLSelectElement>('#dnb-n-select');
    const soundToggle = container.querySelector<HTMLInputElement>('#dnb-sound-toggle');
    const pbEl = container.querySelector<HTMLElement>('#dnb-pb');
    const stepEl = container.querySelector<HTMLElement>('#dnb-step');
    const ruleBadgeEl = container.querySelector<HTMLElement>('#dnb-rule-badge');
    const letterEl = container.querySelector<HTMLElement>('#dnb-letter');
    const posScoreEl = container.querySelector<HTMLElement>('#dnb-pos-score');
    const letScoreEl = container.querySelector<HTMLElement>('#dnb-let-score');
    const cells = container.querySelectorAll<HTMLElement>('.dnb-cell');
    const posBtn = container.querySelector<HTMLButtonElement>('#dnb-pos-btn');
    const letBtn = container.querySelector<HTMLButtonElement>('#dnb-let-btn');
    const startBtn = container.querySelector<HTMLButtonElement>('#dnb-start-btn');
    const statusEl = container.querySelector<HTMLElement>('#dnb-status');
    const resultsView = container.querySelector<HTMLElement>('#dnb-results-view');

    if (nSelect) nSelect.value = String(nLevel);

    function refreshPb(): void {
        const s = callbacks.getState().pbs;
        if (pbEl) pbEl.textContent = `Best: ${s.dualNBackMaxN}-Back (${s.dualNBackBestAcc}%)`;
        if (ruleBadgeEl) ruleBadgeEl.textContent = `${nLevel}-Back`;
        if (startBtn && !isRunning) startBtn.textContent = `Start ${nLevel}-Back`;
    }

    function speakLetter(ch: string): void {
        if (!soundOn || !('speechSynthesis' in window)) return;
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(ch.toLowerCase());
        utter.rate = 1.15;
        window.speechSynthesis.speak(utter);
    }

    function buildSequence(): NBackStimulus[] {
        const list: NBackStimulus[] = [];
        for (let i = 0; i < TOTAL_STEPS; i++) {
            let pos = Math.floor(Math.random() * 9);
            let letter: string = LETTERS[Math.floor(Math.random() * LETTERS.length)] as
                'T' | 'S' | 'C' | 'L' | 'R' | 'H' | 'K' | 'Q';
            if (i >= nLevel) {
                const prev = list[i - nLevel] as NBackStimulus;
                if (Math.random() < 0.32) pos = prev.pos;
                if (Math.random() < 0.32) letter = prev.letter;
            }
            list.push({ pos, letter });
        }
        return list;
    }

    function scoreCurrentStep(): void {
        if (currentIdx < nLevel) return;
        const curr = sequence[currentIdx] as NBackStimulus;
        const prev = sequence[currentIdx - nLevel] as NBackStimulus;
        const isPosMatch = curr.pos === prev.pos;
        const isLetterMatch = curr.letter === prev.letter;

        const feedbackNotes: string[] = [];

        if (isPosMatch) {
            posTargets += 1;
            if (posMatchPressed) {
                posHits += 1;
                feedbackNotes.push('Pos ✓');
            } else {
                feedbackNotes.push('Missed Pos');
            }
        } else if (posMatchPressed) {
            posFalseAlarms += 1;
            feedbackNotes.push('Pos False Alarm');
        }

        if (isLetterMatch) {
            letterTargets += 1;
            if (letterMatchPressed) {
                letterHits += 1;
                feedbackNotes.push('Letter ✓');
            } else {
                feedbackNotes.push('Missed Letter');
            }
        } else if (letterMatchPressed) {
            letterFalseAlarms += 1;
            feedbackNotes.push('Letter False Alarm');
        }

        if (posScoreEl) posScoreEl.textContent = `${posHits}/${posTargets}`;
        if (letScoreEl) letScoreEl.textContent = `${letterHits}/${letterTargets}`;

        if (statusEl && feedbackNotes.length > 0) {
            const hasErr = feedbackNotes.some(n => n.includes('Missed') || n.includes('False'));
            statusEl.textContent = `Last step: ${feedbackNotes.join(' · ')}`;
            statusEl.className = `ff-feedback font-mono ${hasErr ? 'text-rose' : 'text-mint'}`;
        }
    }

    function abortRun(): void {
        isRunning = false;
        window.clearTimeout(stepTimer);
        window.clearTimeout(hideTimer);
        cells.forEach(c => {
            c.classList.remove('is-lit');
        });
        if (letterEl) letterEl.textContent = '—';
        if (stepEl) stepEl.textContent = `0 / ${TOTAL_STEPS}`;
        if (posBtn) posBtn.disabled = true;
        if (letBtn) letBtn.disabled = true;
        if (statusEl) {
            statusEl.textContent = `Compare the current square & letter to ${nLevel} steps ago. Press ← or → on a match.`;
            statusEl.className = 'ff-feedback font-mono';
        }
        refreshPb();
    }

    function finishRun(): void {
        isRunning = false;
        window.clearTimeout(stepTimer);
        window.clearTimeout(hideTimer);
        cells.forEach(c => {
            c.classList.remove('is-lit');
        });
        if (letterEl) letterEl.textContent = '—';
        if (posBtn) posBtn.disabled = true;
        if (letBtn) letBtn.disabled = true;

        const totalPossible = posTargets + letterTargets;
        const totalHits = posHits + letterHits;
        const penalties = posFalseAlarms + letterFalseAlarms;
        const acc =
            totalPossible > 0 ? Math.max(0, Math.round(((totalHits - penalties * 0.5) / totalPossible) * 100)) : 100;

        const posPct = posTargets > 0 ? Math.round((posHits / posTargets) * 100) : 100;
        const letPct = letterTargets > 0 ? Math.round((letterHits / letterTargets) * 100) : 100;

        const state = callbacks.getState();
        const isNewPb =
            nLevel > state.pbs.dualNBackMaxN ||
            (nLevel === state.pbs.dualNBackMaxN && acc > state.pbs.dualNBackBestAcc);

        if (isNewPb) {
            state.pbs.dualNBackMaxN = nLevel;
            state.pbs.dualNBackBestAcc = acc;
            callbacks.persist();
        }

        const advice =
            acc >= 85 && nLevel < 4
                ? `Great mastery (≥85%)! Try ${nLevel + 1}-Back next.`
                : acc < 50 && nLevel > 1
                  ? `Heavy load (<50%) — drop to ${nLevel - 1}-Back to build flow.`
                  : `Stay at ${nLevel}-Back until you clear ≥85%.`;

        if (statusEl) {
            statusEl.textContent = `Finished ${nLevel}-Back · ${acc}% accuracy`;
            statusEl.className = 'ff-feedback font-mono text-mint';
        }

        if (resultsView) {
            resultsView.innerHTML = `
                <div class="zm-results-header">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong style="font-size:0.92rem;">${nLevel}-Back Result: ${acc}% Accuracy</strong>
                        ${isNewPb ? '<span class="pill-badge is-complete">★ NEW PERSONAL BEST</span>' : ''}
                    </div>
                    <button type="button" class="btn-action-pill highlight" id="dnb-retry-btn">Run Again</button>
                </div>
                <div class="zm-stats-quad">
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">POSITION MATCH</span>
                        <strong class="font-mono">${posHits}/${posTargets} (${posPct}%)</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">LETTER MATCH</span>
                        <strong class="font-mono">${letterHits}/${letterTargets} (${letPct}%)</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">FALSE ALARMS</span>
                        <strong class="font-mono">${penalties}</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">NEXT TARGET</span>
                        <strong class="font-mono">${advice}</strong>
                    </div>
                </div>
            `;
            resultsView.classList.remove('is-hidden');
            resultsView.querySelector<HTMLButtonElement>('#dnb-retry-btn')?.addEventListener('click', startRun);
        }

        refreshPb();
        callbacks.onModuleComplete('dual-n-back', acc, `${nLevel}-Back (${acc}%)`, isNewPb);
    }

    function advanceStep(): void {
        if (!isRunning) return;
        if (currentIdx >= 0) scoreCurrentStep();

        currentIdx += 1;
        if (currentIdx >= TOTAL_STEPS) {
            finishRun();
            return;
        }

        posMatchPressed = false;
        letterMatchPressed = false;
        posBtn?.classList.remove('active');
        letBtn?.classList.remove('active');

        const canMatchNow = currentIdx >= nLevel;
        if (posBtn) posBtn.disabled = !canMatchNow;
        if (letBtn) letBtn.disabled = !canMatchNow;

        if (!canMatchNow && statusEl) {
            statusEl.textContent = `Memorize warm-up (${currentIdx + 1}/${nLevel}) — matches start on Step ${nLevel + 1}!`;
            statusEl.className = 'ff-feedback font-mono';
        } else if (currentIdx === nLevel && statusEl) {
            statusEl.textContent = `Active! Compare NOW to Step 1 (Press ← or → if matching)`;
            statusEl.className = 'ff-feedback font-mono';
        }

        const stim = sequence[currentIdx] as NBackStimulus;
        cells.forEach(c => {
            c.classList.remove('is-lit');
        });
        cells.item(stim.pos).classList.add('is-lit');

        if (stepEl) stepEl.textContent = `${currentIdx + 1} / ${TOTAL_STEPS}`;
        if (letterEl) letterEl.textContent = stim.letter;
        speakLetter(stim.letter);

        hideTimer = window.setTimeout(() => {
            cells.forEach(c => {
                c.classList.remove('is-lit');
            });
            if (letterEl) letterEl.textContent = '·';
        }, 1050);

        stepTimer = window.setTimeout(advanceStep, 2400);
    }

    function startRun(): void {
        window.clearTimeout(stepTimer);
        window.clearTimeout(hideTimer);
        isRunning = true;
        sequence = buildSequence();
        currentIdx = -1;
        posHits = 0;
        posTargets = 0;
        posFalseAlarms = 0;
        letterHits = 0;
        letterTargets = 0;
        letterFalseAlarms = 0;

        resultsView?.classList.add('is-hidden');
        if (posScoreEl) posScoreEl.textContent = '0/0';
        if (letScoreEl) letScoreEl.textContent = '0/0';
        if (startBtn) startBtn.textContent = 'Stop';
        startBtn?.blur();

        callbacks.onModuleStart('dual-n-back');
        advanceStep();
    }

    function triggerPosMatch(): void {
        if (!isRunning || currentIdx < nLevel) return;
        posMatchPressed = true;
        posBtn?.classList.add('active');
    }

    function triggerLetterMatch(): void {
        if (!isRunning || currentIdx < nLevel) return;
        letterMatchPressed = true;
        letBtn?.classList.add('active');
    }

    nSelect?.addEventListener('change', () => {
        if (isRunning) abortRun();
        nLevel = parseInt(nSelect.value, 10) || 2;
        if (statusEl) {
            statusEl.textContent = `Compare the current square & letter to ${nLevel} steps ago. Press ← or → on a match.`;
            statusEl.className = 'ff-feedback font-mono';
        }
        refreshPb();
    });

    soundToggle?.addEventListener('change', () => {
        soundOn = soundToggle.checked;
    });

    posBtn?.addEventListener('click', triggerPosMatch);
    letBtn?.addEventListener('click', triggerLetterMatch);

    startBtn?.addEventListener('click', () => {
        if (isRunning) {
            abortRun();
            return;
        }
        startRun();
    });

    refreshPb();

    return {
        focusStart: (): void => {
            startBtn?.focus({ preventScroll: true });
        },
        start: (): void => {
            if (!isRunning) startRun();
        },
        isActive: (): boolean => isRunning,
        handleKey: (key: string): boolean => {
            if (!isRunning) return false;
            if (key === 'Escape') {
                abortRun();
                return true;
            }
            const lower = key.toLowerCase();
            if (lower === 'arrowleft') {
                triggerPosMatch();
                return true;
            }
            if (lower === 'arrowright') {
                triggerLetterMatch();
                return true;
            }
            return false;
        },
        stop: (): void => {
            if (isRunning) abortRun();
        }
    };
}
