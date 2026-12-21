import type { ModuleCallbacks } from '../../types';
import { getFlashFocusGuideHtml } from './flashFocusGuide';

const TOTAL_TRIALS = 10;
const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

/** Arrow keys for each of DIRS; corners take both. */
const DIR_ARROWS = ['↑', '↑→', '→', '↓→', '↓', '↓←', '←', '↑←'] as const;

type FlashPhase = 'idle' | 'flashing' | 'pick-shape' | 'pick-dir';

const KEY_TO_DIR: Record<string, number | undefined> = {
    w: 0,
    e: 1,
    d: 2,
    c: 3,
    x: 4,
    z: 5,
    a: 6,
    q: 7,
    '8': 0,
    '9': 1,
    '6': 2,
    '3': 3,
    '2': 4,
    '1': 5,
    '4': 6,
    '7': 7
};

/** The ring direction for the arrow keys pressed together, or undefined when they cancel out. */
function arrowDir(keys: Set<string>): number | undefined {
    const x = Number(keys.has('arrowright')) - Number(keys.has('arrowleft'));
    const y = Number(keys.has('arrowdown')) - Number(keys.has('arrowup'));
    if (x === 0) return y === 0 ? undefined : y < 0 ? 0 : 4;
    if (x > 0) return y < 0 ? 1 : y > 0 ? 3 : 2;
    return y < 0 ? 7 : y > 0 ? 5 : 6;
}

export function mountFlashFocus(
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
    guideMount.innerHTML = getFlashFocusGuideHtml();

    let isRunning = false;
    let phase: FlashPhase = 'idle';
    let timerId: number | undefined;
    let trialIdx = 0;
    let flashMs = 240;
    let correctCount = 0;
    let bestThreshold = 240;

    let targetShape: 'diamond' | 'circle' = 'diamond';
    let targetDir = 0;
    let pickedShape: 'diamond' | 'circle' | null = null;
    const arrows = new Set<string>();

    container.innerHTML = `
        <div class="ff-shell">
            <div class="zm-hud-bar">
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">TRIAL</span>
                    <span class="zm-hud-v font-mono" id="ff-trial">0 / ${TOTAL_TRIALS}</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">FLASH SPEED</span>
                    <span class="zm-hud-v font-mono" id="ff-speed">240 ms</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">ACCURACY</span>
                    <span class="zm-hud-v font-mono" id="ff-acc">100%</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">BEST THRESHOLD</span>
                    <span class="zm-hud-v font-mono" id="ff-pb">--</span>
                </div>
            </div>

            <div class="ff-stage" id="ff-stage">
                <div class="ff-idle-view" id="ff-idle">
                    <p class="zm-idle-copy">
                        Spot the <strong>center shape</strong> (◆ or ●) and the <strong>outer ring dot</strong>
                        simultaneously as the flash speeds up. Keys: ← → for the shape, then arrows for the dot (two at
                        once for corners).
                    </p>
                    <button type="button" class="btn-action-primary" id="ff-start-btn">Start Flash Focus (10 Trials)</button>
                </div>

                <div class="ff-arena is-hidden" id="ff-arena">
                    <div class="ff-ring" id="ff-ring">
                        <div class="ff-center-box" id="ff-center">+</div>
                        ${DIRS.map(
                            (label, idx) => `
                            <button
                                type="button"
                                class="ff-node ff-node-${idx}"
                                data-dir="${idx}"
                                aria-label="Direction ${label}"
                            ></button>
                        `
                        ).join('')}
                        ${DIR_ARROWS.map(
                            (arrows, idx) => `<kbd class="ff-key ff-key-${idx}" aria-hidden="true">${arrows}</kbd>`
                        ).join('')}
                    </div>

                    <div class="ff-prompt-panel is-hidden" id="ff-prompt-panel">
                        <div class="ff-prompt-step" id="ff-step-label">1. Which center shape flashed?</div>
                        <div class="ff-shape-btns" id="ff-shape-btns">
                            <button type="button" class="btn-action-pill" data-shape="diamond">◆ Diamond<kbd class="ff-key">←</kbd></button>
                            <button type="button" class="btn-action-pill" data-shape="circle">● Circle<kbd class="ff-key">→</kbd></button>
                        </div>
                    </div>
                    <div class="ff-feedback font-mono" id="ff-feedback"></div>
                </div>
            </div>

            <div class="zm-results-panel is-hidden" id="ff-results-view"></div>
        </div>
    `;

    const trialEl = container.querySelector<HTMLElement>('#ff-trial');
    const speedEl = container.querySelector<HTMLElement>('#ff-speed');
    const accEl = container.querySelector<HTMLElement>('#ff-acc');
    const pbEl = container.querySelector<HTMLElement>('#ff-pb');

    const idleEl = container.querySelector<HTMLElement>('#ff-idle');
    const arenaEl = container.querySelector<HTMLElement>('#ff-arena');
    const centerEl = container.querySelector<HTMLElement>('#ff-center');
    const promptPanel = container.querySelector<HTMLElement>('#ff-prompt-panel');
    const stepLabel = container.querySelector<HTMLElement>('#ff-step-label');
    const shapeBtnsWrap = container.querySelector<HTMLElement>('#ff-shape-btns');
    const feedbackEl = container.querySelector<HTMLElement>('#ff-feedback');
    const startBtn = container.querySelector<HTMLButtonElement>('#ff-start-btn');
    const resultsView = container.querySelector<HTMLElement>('#ff-results-view');
    const nodes = container.querySelectorAll<HTMLButtonElement>('.ff-node');
    const shapeBtns = container.querySelectorAll<HTMLButtonElement>('#ff-shape-btns button');

    function refreshPb(): void {
        const pb = callbacks.getState().pbs.flashFocusBestMs;
        if (pbEl) pbEl.textContent = pb !== null ? `${pb} ms` : '--';
    }

    function updateHud(): void {
        if (trialEl) trialEl.textContent = `${trialIdx} / ${TOTAL_TRIALS}`;
        if (speedEl) speedEl.textContent = `${flashMs} ms`;
        const pct = trialIdx > 0 ? Math.round((correctCount / trialIdx) * 100) : 100;
        if (accEl) accEl.textContent = `${pct}%`;
    }

    function setNodesMode(mode: 'idle' | 'flash' | 'pick'): void {
        nodes.forEach((n, idx) => {
            n.classList.remove('is-target', 'is-distractor', 'is-pickable', 'is-correct', 'is-wrong');
            n.disabled = mode !== 'pick';
            if (mode === 'flash') {
                if (idx === targetDir) n.classList.add('is-target');
                else if (flashMs <= 190) n.classList.add('is-distractor');
            } else if (mode === 'pick') {
                n.classList.add('is-pickable');
            }
        });
    }

    function pickShape(shape: 'diamond' | 'circle'): void {
        if (!isRunning || phase !== 'pick-shape') return;
        pickedShape = shape;
        phase = 'pick-dir';
        arrows.clear();
        shapeBtnsWrap?.classList.add('is-hidden');
        if (stepLabel) stepLabel.textContent = '2. Where was the dot? Arrows (two for corners) or click';
        setNodesMode('pick');
    }

    function runNextTrial(): void {
        if (!isRunning) return;
        if (trialIdx >= TOTAL_TRIALS) {
            finishSession(true);
            return;
        }

        phase = 'flashing';
        pickedShape = null;
        targetShape = Math.random() < 0.5 ? 'diamond' : 'circle';
        targetDir = Math.floor(Math.random() * 8);

        promptPanel?.classList.add('is-hidden');
        if (feedbackEl) {
            feedbackEl.textContent = 'Focus on the center +';
            feedbackEl.className = 'ff-feedback font-mono';
        }
        if (centerEl) centerEl.textContent = '+';
        setNodesMode('idle');

        timerId = window.setTimeout(() => {
            if (!isRunning) return;
            if (centerEl) centerEl.textContent = targetShape === 'diamond' ? '◆' : '●';
            setNodesMode('flash');

            timerId = window.setTimeout(() => {
                if (!isRunning) return;
                if (centerEl) centerEl.textContent = '#';
                setNodesMode('idle');

                timerId = window.setTimeout(() => {
                    if (!isRunning) return;
                    phase = 'pick-shape';
                    if (centerEl) centerEl.textContent = '?';
                    promptPanel?.classList.remove('is-hidden');
                    shapeBtnsWrap?.classList.remove('is-hidden');
                    if (stepLabel) stepLabel.textContent = '1. Which center shape flashed?';
                    if (feedbackEl) feedbackEl.textContent = '';
                }, 140);
            }, flashMs);
        }, 420);
    }

    function handleDirPick(dirIdx: number): void {
        if (!isRunning || pickedShape === null || phase !== 'pick-dir') return;
        phase = 'flashing';
        trialIdx += 1;
        const isCorrect = pickedShape === targetShape && dirIdx === targetDir;
        setNodesMode('idle');

        if (isCorrect) {
            correctCount += 1;
            bestThreshold = Math.min(bestThreshold, flashMs);
            nodes.item(dirIdx).classList.add('is-correct');
            if (feedbackEl) {
                feedbackEl.textContent = `✓ Sharp! (${flashMs}ms)`;
                feedbackEl.className = 'ff-feedback font-mono text-mint';
            }
            flashMs = Math.max(55, flashMs - 25);
        } else {
            nodes.item(targetDir).classList.add('is-correct');
            if (dirIdx !== targetDir) nodes.item(dirIdx).classList.add('is-wrong');
            if (feedbackEl) {
                feedbackEl.textContent = `✕ Was ${targetShape === 'diamond' ? '◆' : '●'} + ${DIRS[targetDir]}`;
                feedbackEl.className = 'ff-feedback font-mono text-rose';
            }
            flashMs = Math.min(480, flashMs + 35);
        }

        promptPanel?.classList.add('is-hidden');
        updateHud();

        timerId = window.setTimeout(() => {
            runNextTrial();
        }, 650);
    }

    function startSession(): void {
        startBtn?.blur();
        window.clearTimeout(timerId);
        isRunning = true;
        phase = 'flashing';
        trialIdx = 0;
        flashMs = 240;
        correctCount = 0;
        bestThreshold = 240;
        resultsView?.classList.add('is-hidden');
        idleEl?.classList.add('is-hidden');
        arenaEl?.classList.remove('is-hidden');
        updateHud();
        callbacks.onModuleStart('flash-focus');
        runNextTrial();
    }

    function finishSession(completedNormally = true): void {
        isRunning = false;
        phase = 'idle';
        window.clearTimeout(timerId);
        arenaEl?.classList.add('is-hidden');
        idleEl?.classList.remove('is-hidden');

        if (!completedNormally) {
            resultsView?.classList.add('is-hidden');
            trialIdx = 0;
            correctCount = 0;
            updateHud();
            return;
        }

        const acc = Math.round((correctCount / TOTAL_TRIALS) * 100);
        const state = callbacks.getState();
        const prevBest = state.pbs.flashFocusBestMs;
        const qualified = acc >= 60;
        const isNewPb = qualified && (prevBest === null || bestThreshold < prevBest);
        if (isNewPb) {
            state.pbs.flashFocusBestMs = bestThreshold;
            callbacks.persist();
        }
        refreshPb();

        if (resultsView) {
            resultsView.innerHTML = `
                <div class="zm-results-header">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong style="font-size:0.92rem;">Threshold: ${bestThreshold} ms (${acc}% accuracy)</strong>
                        ${isNewPb ? '<span class="pill-badge is-complete">★ NEW PERSONAL BEST</span>' : ''}
                    </div>
                    <button type="button" class="btn-action-pill highlight" id="ff-retry-btn">Run Again</button>
                </div>
                <div class="zm-stats-quad">
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">BEST FLASH</span>
                        <strong class="font-mono">${bestThreshold} ms</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">CORRECT TRIALS</span>
                        <strong class="font-mono">${correctCount} / ${TOTAL_TRIALS}</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">ACCURACY</span>
                        <strong class="font-mono">${acc}%</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">PB QUALIFIED</span>
                        <strong class="font-mono">${qualified ? 'Yes (≥60%)' : 'Need ≥60%'}</strong>
                    </div>
                </div>
            `;
            resultsView.classList.remove('is-hidden');
            resultsView.querySelector<HTMLButtonElement>('#ff-retry-btn')?.addEventListener('click', startSession);
        }

        callbacks.onModuleComplete('flash-focus', bestThreshold, `${bestThreshold}ms (${acc}%)`, isNewPb);
    }

    shapeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const shape = btn.getAttribute('data-shape') as 'diamond' | 'circle' | null;
            if (shape) pickShape(shape);
        });
    });

    nodes.forEach(node => {
        node.addEventListener('click', () => {
            const idx = parseInt(node.getAttribute('data-dir') ?? '-1', 10);
            if (idx >= 0) handleDirPick(idx);
        });
    });

    startBtn?.addEventListener('click', startSession);

    // Picked on release, so both arrows of a corner have time to go down
    window.addEventListener('keyup', (e: KeyboardEvent) => {
        if (!arrows.has(e.key.toLowerCase())) return;
        const dirIdx = arrowDir(arrows);
        arrows.clear();
        if (dirIdx !== undefined) handleDirPick(dirIdx);
    });

    refreshPb();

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
            const lower = key.toLowerCase();
            if (phase === 'pick-shape') {
                if (lower === '1' || lower === 'f' || lower === 'arrowleft') {
                    pickShape('diamond');
                    return true;
                }
                if (lower === '2' || lower === 'j' || lower === 'arrowright') {
                    pickShape('circle');
                    return true;
                }
                return false;
            }
            if (phase === 'pick-dir') {
                if (lower.startsWith('arrow')) {
                    arrows.add(lower);
                    return true;
                }
                const dirIdx = KEY_TO_DIR[lower];
                if (dirIdx !== undefined) {
                    handleDirPick(dirIdx);
                    return true;
                }
            }
            // An early or late arrow must not scroll the page mid-run
            return lower.startsWith('arrow');
        },
        stop: (): void => {
            if (isRunning) finishSession(false);
        }
    };
}
