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
): { handleKey: (key: string) => boolean; stop: () => void } {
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
                    <span class="zm-hud-k">LETTER</span>
                    <span class="zm-hud-v font-mono" id="dnb-letter">-</span>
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
                <div class="dnb-grid" id="dnb-grid">
                    ${Array.from({ length: 9 })
                        .map((_, idx) => `<div class="dnb-cell" data-cell="${idx}"></div>`)
                        .join('')}
                </div>

                <div class="dnb-action-row">
                    <button type="button" class="btn-action-pill dnb-match-btn" id="dnb-pos-btn" disabled>
                        Position Match <kbd>A</kbd>
                    </button>
                    <button type="button" class="btn-action-primary" id="dnb-start-btn">Start 2-Back</button>
                    <button type="button" class="btn-action-pill dnb-match-btn" id="dnb-let-btn" disabled>
                        Letter Match <kbd>L</kbd>
                    </button>
                </div>
                <div class="ff-feedback font-mono" id="dnb-status">
                    Match if the grid square or letter equals the one <strong>${nLevel} steps ago</strong>.
                </div>
            </div>
        </div>
    `;

    const nSelect = container.querySelector<HTMLSelectElement>('#dnb-n-select');
    const soundToggle = container.querySelector<HTMLInputElement>('#dnb-sound-toggle');
    const pbEl = container.querySelector<HTMLElement>('#dnb-pb');
    const stepEl = container.querySelector<HTMLElement>('#dnb-step');
    const letterEl = container.querySelector<HTMLElement>('#dnb-letter');
    const posScoreEl = container.querySelector<HTMLElement>('#dnb-pos-score');
    const letScoreEl = container.querySelector<HTMLElement>('#dnb-let-score');
    const cells = container.querySelectorAll<HTMLElement>('.dnb-cell');
    const posBtn = container.querySelector<HTMLButtonElement>('#dnb-pos-btn');
    const letBtn = container.querySelector<HTMLButtonElement>('#dnb-let-btn');
    const startBtn = container.querySelector<HTMLButtonElement>('#dnb-start-btn');
    const statusEl = container.querySelector<HTMLElement>('#dnb-status');

    if (nSelect) nSelect.value = String(nLevel);

    function refreshPb(): void {
        const s = callbacks.getState().pbs;
        if (pbEl) pbEl.textContent = `Best: ${s.dualNBackMaxN}-Back (${s.dualNBackBestAcc}%)`;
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
            let letter: string = LETTERS[Math.floor(Math.random() * LETTERS.length)];
            if (i >= nLevel) {
                const prev = list[i - nLevel];
                if (Math.random() < 0.3) pos = prev.pos;
                if (Math.random() < 0.3) letter = prev.letter;
            }
            list.push({ pos, letter });
        }
        return list;
    }

    function scoreCurrentStep(): void {
        if (currentIdx < nLevel) return;
        const curr = sequence[currentIdx];
        const prev = sequence[currentIdx - nLevel];
        const isPosMatch = curr.pos === prev.pos;
        const isLetterMatch = curr.letter === prev.letter;

        if (isPosMatch) {
            posTargets++;
            if (posMatchPressed) posHits++;
        } else if (posMatchPressed) {
            posFalseAlarms++;
        }

        if (isLetterMatch) {
            letterTargets++;
            if (letterMatchPressed) letterHits++;
        } else if (letterMatchPressed) {
            letterFalseAlarms++;
        }

        if (posScoreEl) posScoreEl.textContent = `${posHits}/${posTargets}`;
        if (letScoreEl) letScoreEl.textContent = `${letterHits}/${letterTargets}`;
    }

    function advanceStep(): void {
        if (!isRunning) return;
        if (currentIdx >= 0) scoreCurrentStep();

        currentIdx++;
        if (currentIdx >= TOTAL_STEPS) {
            finishRun();
            return;
        }

        posMatchPressed = false;
        letterMatchPressed = false;
        posBtn?.classList.remove('active');
        letBtn?.classList.remove('active');

        const stim = sequence[currentIdx];
        cells.forEach(c => {
            c.classList.remove('is-lit');
        });
        cells[stim.pos]?.classList.add('is-lit');

        if (stepEl) stepEl.textContent = `${currentIdx + 1} / ${TOTAL_STEPS}`;
        if (letterEl) letterEl.textContent = stim.letter;
        speakLetter(stim.letter);

        hideTimer = window.setTimeout(() => {
            cells.forEach(c => {
                c.classList.remove('is-lit');
            });
            if (letterEl) letterEl.textContent = '·';
        }, 950);

        stepTimer = window.setTimeout(advanceStep, 2300);
    }

    function finishRun(): void {
        isRunning = false;
        window.clearTimeout(stepTimer);
        window.clearTimeout(hideTimer);
        cells.forEach(c => {
            c.classList.remove('is-lit');
        });
        if (posBtn) posBtn.disabled = true;
        if (letBtn) letBtn.disabled = true;

        const totalPossible = posTargets + letterTargets;
        const totalHits = posHits + letterHits;
        const penalties = posFalseAlarms + letterFalseAlarms;
        const acc =
            totalPossible > 0 ? Math.max(0, Math.round(((totalHits - penalties * 0.5) / totalPossible) * 100)) : 100;

        const state = callbacks.getState();
        const isNewPb =
            nLevel > state.pbs.dualNBackMaxN ||
            (nLevel === state.pbs.dualNBackMaxN && acc > state.pbs.dualNBackBestAcc);

        if (isNewPb) {
            state.pbs.dualNBackMaxN = nLevel;
            state.pbs.dualNBackBestAcc = acc;
            callbacks.persist();
        }

        if (statusEl) {
            statusEl.textContent = `Finished ${nLevel}-Back · Accuracy: ${acc}% (False alarms: ${penalties})`;
        }
        refreshPb();
        callbacks.onModuleComplete('dual-n-back', acc, `${nLevel}-Back (${acc}%)`, isNewPb);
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
        if (isRunning) finishRun();
        nLevel = parseInt(nSelect.value, 10) || 2;
        refreshPb();
    });

    soundToggle?.addEventListener('change', () => {
        soundOn = soundToggle.checked;
    });

    posBtn?.addEventListener('click', triggerPosMatch);
    letBtn?.addEventListener('click', triggerLetterMatch);

    startBtn?.addEventListener('click', () => {
        if (isRunning) {
            isRunning = false;
            window.clearTimeout(stepTimer);
            window.clearTimeout(hideTimer);
            cells.forEach(c => {
                c.classList.remove('is-lit');
            });
            if (posBtn) posBtn.disabled = true;
            if (letBtn) letBtn.disabled = true;
            refreshPb();
            return;
        }

        isRunning = true;
        sequence = buildSequence();
        currentIdx = -1;
        posHits = 0;
        posTargets = 0;
        posFalseAlarms = 0;
        letterHits = 0;
        letterTargets = 0;
        letterFalseAlarms = 0;

        if (posScoreEl) posScoreEl.textContent = '0/0';
        if (letScoreEl) letScoreEl.textContent = '0/0';
        if (posBtn) posBtn.disabled = false;
        if (letBtn) letBtn.disabled = false;
        if (startBtn) startBtn.textContent = 'Stop';
        if (statusEl) statusEl.textContent = `Running ${nLevel}-Back... Press A (Pos) or L (Letter) on matches.`;

        callbacks.onModuleStart('dual-n-back');
        advanceStep();
    });

    refreshPb();

    return {
        handleKey: (key: string): boolean => {
            if (!isRunning) return false;
            const lower = key.toLowerCase();
            if (lower === 'a') {
                triggerPosMatch();
                return true;
            }
            if (lower === 'l') {
                triggerLetterMatch();
                return true;
            }
            return false;
        },
        stop: (): void => {
            isRunning = false;
            window.clearTimeout(stepTimer);
            window.clearTimeout(hideTimer);
            cells.forEach(c => {
                c.classList.remove('is-lit');
            });
            if (posBtn) posBtn.disabled = true;
            if (letBtn) letBtn.disabled = true;
            refreshPb();
        }
    };
}
