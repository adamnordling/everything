import type { ModuleCallbacks } from '../../types';
import { getSpatialGridGuideHtml } from './spatialGridGuide';

type SpatialMode = 'chimp' | 'chimp-flash' | 'corsi';

const GRID_ROWS = 5;
const GRID_COLS = 6;
const TOTAL_CELLS = GRID_ROWS * GRID_COLS;
const START_SPAN = 4;
const MAX_LIVES = 3;

export function mountSpatialGrid(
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
    guideMount.innerHTML = getSpatialGridGuideHtml();

    let mode: SpatialMode = 'chimp';
    let reverseOrder = false;
    let isRunning = false;
    let isRevealing = false;
    let awaitingRecall = false;

    let currentSpan = START_SPAN;
    let maxClearedSpan = 0;
    let boardsCleared = 0;
    let lives = MAX_LIVES;
    let totalClicks = 0;
    let correctClicks = 0;
    let studyTimesMs: number[] = [];

    let sequenceCells: number[] = [];
    let expectedOrder: number[] = [];
    let recallCursor = 0;
    let masked = false;
    let boardShownAt = 0;
    let timers: number[] = [];

    container.innerHTML = `
        <div class="sg-shell">
            <div class="zm-toolbar">
                <div class="sg-controls-left">
                    <div class="sg-mode-pills" id="sg-modes">
                        <button type="button" class="preset-chip-btn active" data-sg-mode="chimp">Chimp (Classic)</button>
                        <button type="button" class="preset-chip-btn" data-sg-mode="chimp-flash">Chimp Flash</button>
                        <button type="button" class="preset-chip-btn" data-sg-mode="corsi">Corsi Sequence</button>
                    </div>
                    <label class="feature-toggle-label is-hidden" id="sg-reverse-wrap">
                        <input type="checkbox" id="sg-reverse-check" class="task-check-custom" />
                        <span>Reverse Order</span>
                    </label>
                </div>
                <div class="zm-live-pb" id="sg-pb">Best Span: --</div>
            </div>

            <div class="zm-hud-bar">
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">SPAN LEVEL</span>
                    <span class="zm-hud-v font-mono" id="sg-span-val">${START_SPAN}</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">LIVES</span>
                    <span class="zm-hud-v font-mono text-rose" id="sg-lives-val">♥♥♥</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">CLEARED</span>
                    <span class="zm-hud-v font-mono" id="sg-cleared-val">0</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">ACCURACY</span>
                    <span class="zm-hud-v font-mono" id="sg-acc-val">100%</span>
                </div>
            </div>

            <div class="sg-arena" id="sg-arena">
                <div class="sg-idle-overlay" id="sg-idle-view">
                    <p class="zm-idle-copy" id="sg-mode-copy">
                        Memorize numbers <strong>1..N</strong> on the grid. Clicking <strong>1</strong> masks the rest—tap
                        them in ascending order. You have 3 lives.
                    </p>
                    <button type="button" class="btn-action-primary" id="sg-start-btn">
                        Start Spatial Grid (Span ${START_SPAN})
                    </button>
                </div>

                <div class="sg-play-stage is-hidden" id="sg-play-view">
                    <div class="sg-board" id="sg-board">
                        ${Array.from({ length: TOTAL_CELLS })
                            .map(
                                (_, idx) =>
                                    `<button type="button" class="sg-cell" data-sg-cell="${idx}" aria-label="Grid cell ${idx + 1}"></button>`
                            )
                            .join('')}
                    </div>

                    <div class="sg-play-footer">
                        <span class="ff-feedback font-mono" id="sg-status">Click 1 to mask and begin recall</span>
                        <button type="button" class="btn-action-pill" id="sg-abort-btn">Reset Run (Esc)</button>
                    </div>
                </div>
            </div>

            <div class="zm-results-panel is-hidden" id="sg-results-view"></div>
        </div>
    `;

    const modeBtns = container.querySelectorAll<HTMLButtonElement>('[data-sg-mode]');
    const reverseWrap = container.querySelector<HTMLElement>('#sg-reverse-wrap');
    const reverseCheck = container.querySelector<HTMLInputElement>('#sg-reverse-check');
    const pbEl = container.querySelector<HTMLElement>('#sg-pb');

    const spanEl = container.querySelector<HTMLElement>('#sg-span-val');
    const livesEl = container.querySelector<HTMLElement>('#sg-lives-val');
    const clearedEl = container.querySelector<HTMLElement>('#sg-cleared-val');
    const accEl = container.querySelector<HTMLElement>('#sg-acc-val');

    const idleView = container.querySelector<HTMLElement>('#sg-idle-view');
    const playView = container.querySelector<HTMLElement>('#sg-play-view');
    const resultsView = container.querySelector<HTMLElement>('#sg-results-view');
    const modeCopyEl = container.querySelector<HTMLElement>('#sg-mode-copy');
    const startBtn = container.querySelector<HTMLButtonElement>('#sg-start-btn');
    const abortBtn = container.querySelector<HTMLButtonElement>('#sg-abort-btn');
    const statusEl = container.querySelector<HTMLElement>('#sg-status');
    const cells = container.querySelectorAll<HTMLButtonElement>('.sg-cell');

    function clearAllTimers(): void {
        timers.forEach(id => {
            window.clearTimeout(id);
        });
        timers = [];
    }

    function refreshPbLabel(): void {
        const best = callbacks.getState().pbs.spatialGridMax;
        if (pbEl) {
            pbEl.textContent = best > 0 ? `Best Span: ${best}` : 'Best Span: --';
        }
    }

    function updateHud(): void {
        if (spanEl) spanEl.textContent = String(currentSpan);
        if (livesEl) {
            livesEl.textContent = lives > 0 ? '♥'.repeat(lives) + '♡'.repeat(MAX_LIVES - lives) : '♡♡♡';
        }
        if (clearedEl) clearedEl.textContent = String(boardsCleared);
        if (accEl) {
            const pct = totalClicks > 0 ? Math.round((correctClicks / totalClicks) * 100) : 100;
            accEl.textContent = `${pct}%`;
        }
    }

    function resetBoardVisuals(): void {
        cells.forEach(cell => {
            cell.className = 'sg-cell';
            cell.textContent = '';
            cell.disabled = true;
        });
    }

    function pickRandomCells(count: number): number[] {
        const pool = Array.from({ length: TOTAL_CELLS }, (_, i) => i);
        for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = pool[i] as number;
            pool[i] = pool[j] as number;
            pool[j] = tmp;
        }
        return pool.slice(0, Math.min(count, TOTAL_CELLS));
    }

    function maskBoardTiles(): void {
        masked = true;
        sequenceCells.forEach((cellIdx, orderIdx) => {
            if (orderIdx < recallCursor) return;
            const cell = cells.item(cellIdx);

            cell.classList.remove('is-numbered', 'is-lit');
            cell.classList.add('is-masked');
            cell.textContent = '';
            cell.disabled = false;
        });
    }

    function startNextBoard(): void {
        if (!isRunning) return;
        clearAllTimers();
        resetBoardVisuals();
        updateHud();

        sequenceCells = pickRandomCells(currentSpan);
        expectedOrder = mode === 'corsi' && reverseOrder ? [...sequenceCells].reverse() : [...sequenceCells];
        recallCursor = 0;
        masked = false;
        isRevealing = false;
        awaitingRecall = false;

        if (mode === 'corsi') {
            isRevealing = true;
            if (statusEl) {
                statusEl.textContent = reverseOrder
                    ? `Watch ${currentSpan} blocks — repeat in REVERSE order...`
                    : `Watch ${currentSpan} blocks in order...`;
                statusEl.className = 'ff-feedback font-mono';
            }

            sequenceCells.forEach((cellIdx, stepIdx) => {
                const tShow = window.setTimeout(
                    () => {
                        if (!isRunning) return;
                        const cell = cells.item(cellIdx);

                        cell.classList.add('is-lit');
                        cell.textContent = String(stepIdx + 1);

                        const tHide = window.setTimeout(() => {
                            cell.classList.remove('is-lit');
                            cell.textContent = '';
                        }, 480);
                        timers.push(tHide);
                    },
                    360 + stepIdx * 640
                );
                timers.push(tShow);
            });

            const tReady = window.setTimeout(
                () => {
                    if (!isRunning) return;
                    isRevealing = false;
                    awaitingRecall = true;
                    boardShownAt = performance.now();
                    cells.forEach(c => {
                        c.classList.add('is-pickable');
                        c.disabled = false;
                    });
                    if (statusEl) {
                        statusEl.textContent = reverseOrder
                            ? `Tap the ${currentSpan} blocks in REVERSE order!`
                            : `Tap the ${currentSpan} blocks in order!`;
                    }
                },
                360 + sequenceCells.length * 640 + 180
            );
            timers.push(tReady);
            return;
        }

        // Chimp & Chimp Flash modes
        sequenceCells.forEach((cellIdx, orderIdx) => {
            const cell = cells.item(cellIdx);

            cell.classList.add('is-numbered');
            cell.textContent = String(orderIdx + 1);
            cell.disabled = mode === 'chimp-flash';
        });

        boardShownAt = performance.now();

        if (mode === 'chimp-flash') {
            isRevealing = true;
            const previewMs = Math.min(2200, 650 + currentSpan * 150);
            if (statusEl) {
                statusEl.textContent = `Memorize ${currentSpan} positions (${previewMs}ms flash)...`;
                statusEl.className = 'ff-feedback font-mono';
            }
            const tMask = window.setTimeout(() => {
                if (!isRunning) return;
                isRevealing = false;
                awaitingRecall = true;
                maskBoardTiles();
                if (statusEl) statusEl.textContent = `Tap 1 through ${currentSpan} from memory!`;
            }, previewMs);
            timers.push(tMask);
        } else {
            awaitingRecall = true;
            if (statusEl) {
                statusEl.textContent = `Study layout, then click 1 (hides 2..${currentSpan})`;
                statusEl.className = 'ff-feedback font-mono';
            }
        }
    }

    function finishRun(completedNormally: boolean): void {
        isRunning = false;
        isRevealing = false;
        awaitingRecall = false;
        clearAllTimers();
        playView?.classList.add('is-hidden');
        idleView?.classList.remove('is-hidden');

        if (!completedNormally) {
            resultsView?.classList.add('is-hidden');
            updateHud();
            return;
        }

        const accPct = totalClicks > 0 ? Math.round((correctClicks / totalClicks) * 100) : 0;
        const avgStudySec =
            studyTimesMs.length > 0
                ? (studyTimesMs.reduce((a, b) => a + b, 0) / studyTimesMs.length / 1000).toFixed(2)
                : '0.00';

        const state = callbacks.getState();
        const isNewPb = maxClearedSpan > state.pbs.spatialGridMax;
        if (isNewPb) {
            state.pbs.spatialGridMax = maxClearedSpan;
            callbacks.persist();
        }
        refreshPbLabel();

        const modeLabel =
            mode === 'chimp' ? 'Chimp' : mode === 'chimp-flash' ? 'Flash' : reverseOrder ? 'Corsi-Rev' : 'Corsi';

        if (resultsView) {
            resultsView.innerHTML = `
                <div class="zm-results-header">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong style="font-size:0.92rem;">Max Span Cleared: ${maxClearedSpan} tiles</strong>
                        ${isNewPb ? '<span class="pill-badge is-complete">★ NEW PERSONAL BEST</span>' : ''}
                    </div>
                    <button type="button" class="btn-action-pill highlight" id="sg-retry-btn">Run Again</button>
                </div>
                <div class="zm-stats-quad">
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">MODE</span>
                        <strong class="font-mono">${modeLabel}</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">BOARDS CLEARED</span>
                        <strong class="font-mono">${boardsCleared}</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">CLICK ACCURACY</span>
                        <strong class="font-mono">${accPct}%</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">AVG SNAPSHOT TIME</span>
                        <strong class="font-mono">${avgStudySec}s</strong>
                    </div>
                </div>
            `;
            resultsView.classList.remove('is-hidden');
            resultsView.querySelector<HTMLButtonElement>('#sg-retry-btn')?.addEventListener('click', startSession);
        }

        callbacks.onModuleComplete('spatial-grid', maxClearedSpan, `Span ${maxClearedSpan} (${modeLabel})`, isNewPb);
    }

    function handleCellClick(cellIdx: number): void {
        if (!isRunning || isRevealing || !awaitingRecall) return;

        const targetCellIdx = expectedOrder[recallCursor];
        const clickedCell = cells.item(cellIdx);

        totalClicks += 1;

        if (cellIdx === targetCellIdx) {
            correctClicks += 1;

            if (recallCursor === 0) {
                studyTimesMs.push(performance.now() - boardShownAt);
                if (mode === 'chimp' && !masked) {
                    recallCursor = 1;
                    maskBoardTiles();
                } else {
                    recallCursor = 1;
                }
            } else {
                recallCursor += 1;
            }

            const displayNum = mode === 'corsi' && reverseOrder ? currentSpan - recallCursor + 1 : recallCursor;
            clickedCell.classList.remove('is-masked', 'is-numbered', 'is-pickable');
            clickedCell.classList.add('is-correct');
            clickedCell.textContent = String(displayNum);
            clickedCell.disabled = true;

            updateHud();

            if (recallCursor >= expectedOrder.length) {
                awaitingRecall = false;
                boardsCleared += 1;
                maxClearedSpan = Math.max(maxClearedSpan, currentSpan);
                currentSpan = Math.min(TOTAL_CELLS - 4, currentSpan + 1);

                if (statusEl) {
                    statusEl.textContent = `✓ Cleared Span ${maxClearedSpan}! Advancing to ${currentSpan}...`;
                    statusEl.className = 'ff-feedback font-mono text-mint';
                }

                const tNext = window.setTimeout(startNextBoard, 680);
                timers.push(tNext);
            }
        } else {
            // Wrong cell clicked: show truth briefly and lose 1 life
            awaitingRecall = false;
            lives -= 1;

            clickedCell.classList.remove('is-masked', 'is-pickable');
            clickedCell.classList.add('is-wrong');
            clickedCell.textContent = '✕';

            sequenceCells.forEach((seqCellIdx, orderIdx) => {
                const revealCell = cells.item(seqCellIdx);
                if (revealCell.classList.contains('is-correct')) return;
                revealCell.classList.remove('is-masked', 'is-pickable');
                revealCell.classList.add('is-missed-reveal');
                revealCell.textContent = String(orderIdx + 1);
            });

            cells.forEach(c => {
                c.disabled = true;
            });

            updateHud();

            if (lives <= 0) {
                if (statusEl) {
                    statusEl.textContent = `Out of lives! Max cleared span: ${maxClearedSpan}`;
                    statusEl.className = 'ff-feedback font-mono text-rose';
                }
                const tEnd = window.setTimeout(() => {
                    finishRun(true);
                }, 1050);
                timers.push(tEnd);
            } else {
                if (statusEl) {
                    statusEl.textContent = `✕ Missed! ${lives} ${lives === 1 ? 'life' : 'lives'} left — retrying Span ${currentSpan}`;
                    statusEl.className = 'ff-feedback font-mono text-rose';
                }
                const tRetry = window.setTimeout(startNextBoard, 1050);
                timers.push(tRetry);
            }
        }
    }

    function startSession(): void {
        clearAllTimers();
        startBtn?.blur();
        isRunning = true;
        currentSpan = START_SPAN;
        maxClearedSpan = 0;
        boardsCleared = 0;
        lives = MAX_LIVES;
        totalClicks = 0;
        correctClicks = 0;
        studyTimesMs = [];

        resultsView?.classList.add('is-hidden');
        idleView?.classList.add('is-hidden');
        playView?.classList.remove('is-hidden');

        callbacks.onModuleStart('spatial-grid');
        startNextBoard();
    }

    function syncModeDescription(): void {
        if (!modeCopyEl) return;
        if (mode === 'chimp') {
            modeCopyEl.innerHTML =
                'Memorize numbers <strong>1..N</strong> on the grid. Clicking <strong>1</strong> masks the rest—tap them in ascending order. You have 3 lives.';
        } else if (mode === 'chimp-flash') {
            modeCopyEl.innerHTML =
                'Timed snapshot: numbers <strong>1..N</strong> flash briefly then hide automatically—recall the exact ascending path.';
        } else {
            modeCopyEl.innerHTML = reverseOrder
                ? 'Corsi Sequence: tiles light up one by one—tap them back in <strong>REVERSE order</strong>.'
                : 'Corsi Sequence: tiles light up one by one—tap them back in the <strong>exact same order</strong>.';
        }
    }

    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (isRunning) finishRun(false);
            const selected = btn.getAttribute('data-sg-mode') as SpatialMode | null;
            if (!selected) return;
            mode = selected;
            modeBtns.forEach(b => {
                b.classList.toggle('active', b === btn);
            });
            reverseWrap?.classList.toggle('is-hidden', mode !== 'corsi');
            syncModeDescription();
        });
    });

    reverseCheck?.addEventListener('change', () => {
        if (isRunning) finishRun(false);
        reverseOrder = reverseCheck.checked;
        syncModeDescription();
    });

    cells.forEach(cell => {
        cell.addEventListener('click', () => {
            const idx = parseInt(cell.getAttribute('data-sg-cell') ?? '-1', 10);
            if (idx >= 0) handleCellClick(idx);
        });
    });

    startBtn?.addEventListener('click', startSession);
    abortBtn?.addEventListener('click', () => {
        finishRun(false);
    });

    refreshPbLabel();
    updateHud();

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
            return false;
        },
        stop: (): void => {
            if (isRunning) finishRun(false);
        }
    };
}
