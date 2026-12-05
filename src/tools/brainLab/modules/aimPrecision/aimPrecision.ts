import type { ModuleCallbacks } from '../../types';
import { getAimPrecisionGuideHtml } from './aimPrecisionGuide';

type AimMode = 'gridshot' | 'micro' | 'tracking';
type TargetSizeKey = 'large' | 'normal' | 'small';

interface ActiveTarget {
    id: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    spawnedAt: number;
    el: HTMLButtonElement;
}

const TARGET_DIAMETERS: Record<TargetSizeKey, number> = {
    large: 46,
    normal: 34,
    small: 22
};

const TIMED_SEC = 30;
const MICRO_COUNT = 20;

export function mountAimPrecision(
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
    guideMount.innerHTML = getAimPrecisionGuideHtml();

    let mode: AimMode = 'gridshot';
    let sizeKey: TargetSizeKey = 'normal';
    let isRunning = false;

    let timerId: number | undefined;
    let rafId: number | undefined;
    let runStartedAt = 0;
    let lastFrameAt = 0;

    let nextTargetId = 1;
    let targets: ActiveTarget[] = [];
    let hits = 0;
    let misses = 0;
    let streak = 0;
    let bestStreak = 0;
    let reactionTimesMs: number[] = [];
    let lastHitAt = 0;

    container.innerHTML = `
        <div class="ap-shell">
            <div class="zm-toolbar">
                <div class="ap-controls-left">
                    <div class="ap-mode-pills" id="ap-modes">
                        <button type="button" class="preset-chip-btn active" data-ap-mode="gridshot">Gridshot (30s)</button>
                        <button type="button" class="preset-chip-btn" data-ap-mode="micro">Micro-Flick (20)</button>
                        <button type="button" class="preset-chip-btn" data-ap-mode="tracking">Moving Track (30s)</button>
                    </div>
                    <div class="ap-size-pills" id="ap-sizes">
                        <button type="button" class="preset-chip-btn" data-ap-size="large">46px</button>
                        <button type="button" class="preset-chip-btn active" data-ap-size="normal">34px</button>
                        <button type="button" class="preset-chip-btn" data-ap-size="small">22px</button>
                    </div>
                </div>
                <div class="zm-live-pb" id="ap-pb">Best: --</div>
            </div>

            <div class="zm-hud-bar">
                <div class="zm-hud-stat">
                    <span class="zm-hud-k" id="ap-progress-label">TIME</span>
                    <span class="zm-hud-v font-mono" id="ap-progress-val">${TIMED_SEC}s</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">HITS / MISS</span>
                    <span class="zm-hud-v font-mono" id="ap-hits-val">0 / 0</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">ACCURACY</span>
                    <span class="zm-hud-v font-mono" id="ap-acc-val">100%</span>
                </div>
                <div class="zm-hud-stat">
                    <span class="zm-hud-k">AVG / KPS</span>
                    <span class="zm-hud-v font-mono" id="ap-speed-val">--</span>
                </div>
            </div>

            <div class="ap-arena" id="ap-arena">
                <div class="ap-idle-overlay" id="ap-idle-view">
                    <p class="zm-idle-copy" id="ap-mode-desc">
                        3 targets stay active at all times. Click each target cleanly—every miss drops accuracy and
                        penalizes your score (60%+ accuracy required for PBs).
                    </p>
                    <button type="button" class="btn-action-primary" id="ap-start-btn">
                        Start Gridshot (30s)
                    </button>
                </div>
                <div class="ap-play-layer is-hidden" id="ap-play-layer"></div>
            </div>

            <div class="ap-play-footer is-hidden" id="ap-footer">
                <span class="ff-feedback font-mono" id="ap-feedback"></span>
                <button type="button" class="btn-action-pill" id="ap-abort-btn">Reset Run (Esc)</button>
            </div>

            <div class="zm-results-panel is-hidden" id="ap-results-view"></div>
        </div>
    `;

    const modeBtns = container.querySelectorAll<HTMLButtonElement>('[data-ap-mode]');
    const sizeBtns = container.querySelectorAll<HTMLButtonElement>('[data-ap-size]');
    const pbEl = container.querySelector<HTMLElement>('#ap-pb');
    const progressLabelEl = container.querySelector<HTMLElement>('#ap-progress-label');
    const progressValEl = container.querySelector<HTMLElement>('#ap-progress-val');
    const hitsValEl = container.querySelector<HTMLElement>('#ap-hits-val');
    const accValEl = container.querySelector<HTMLElement>('#ap-acc-val');
    const speedValEl = container.querySelector<HTMLElement>('#ap-speed-val');

    const arenaEl = container.querySelector<HTMLElement>('#ap-arena');
    const idleView = container.querySelector<HTMLElement>('#ap-idle-view');
    const playLayer = container.querySelector<HTMLElement>('#ap-play-layer');
    const footerEl = container.querySelector<HTMLElement>('#ap-footer');
    const modeDescEl = container.querySelector<HTMLElement>('#ap-mode-desc');
    const feedbackEl = container.querySelector<HTMLElement>('#ap-feedback');
    const startBtn = container.querySelector<HTMLButtonElement>('#ap-start-btn');
    const abortBtn = container.querySelector<HTMLButtonElement>('#ap-abort-btn');
    const resultsView = container.querySelector<HTMLElement>('#ap-results-view');

    function refreshPbLabel(): void {
        const pbs = callbacks.getState().pbs;
        if (!pbEl) return;
        if (pbs.aimBestScore > 0) {
            const avgTxt = pbs.aimBestAvgMs !== null ? ` · ${pbs.aimBestAvgMs}ms` : '';
            pbEl.textContent = `Best: ${pbs.aimBestScore} pts${avgTxt}`;
        } else {
            pbEl.textContent = 'Best: --';
        }
    }

    function clearLoops(): void {
        window.clearInterval(timerId);
        timerId = undefined;
        if (rafId !== undefined) {
            window.cancelAnimationFrame(rafId);
            rafId = undefined;
        }
    }

    function spawnRipple(x: number, y: number, isHit: boolean): void {
        if (!playLayer) return;
        const dot = document.createElement('span');
        dot.className = `ap-ripple ${isHit ? 'is-hit' : 'is-miss'}`;
        dot.style.left = `${x}px`;
        dot.style.top = `${y}px`;
        playLayer.appendChild(dot);
        window.setTimeout(() => {
            dot.remove();
        }, 360);
    }

    function updateHud(): void {
        const totalClicks = hits + misses;
        const acc = totalClicks > 0 ? Math.round((hits / totalClicks) * 100) : 100;
        const elapsedSec = Math.max(0.2, (performance.now() - runStartedAt) / 1000);

        if (progressLabelEl) {
            progressLabelEl.textContent = mode === 'micro' ? 'TARGETS' : 'TIME';
        }

        if (progressValEl) {
            if (mode === 'micro') {
                progressValEl.textContent = `${hits} / ${MICRO_COUNT}`;
                progressValEl.classList.remove('text-rose');
            } else if (isRunning) {
                const rem = Math.max(0, Math.ceil(TIMED_SEC - elapsedSec));
                progressValEl.textContent = `${rem}s`;
                progressValEl.classList.toggle('text-rose', rem <= 5);
            } else {
                progressValEl.textContent = `${TIMED_SEC}s`;
                progressValEl.classList.remove('text-rose');
            }
        }

        if (hitsValEl) hitsValEl.textContent = `${hits} / ${misses}`;
        if (accValEl) accValEl.textContent = `${acc}%`;

        if (speedValEl) {
            if (hits === 0) {
                speedValEl.textContent = '--';
            } else if (mode === 'micro' && reactionTimesMs.length > 0) {
                const avg = Math.round(reactionTimesMs.reduce((a, b) => a + b, 0) / reactionTimesMs.length);
                speedValEl.textContent = `${avg} ms`;
            } else {
                speedValEl.textContent = `${(hits / elapsedSec).toFixed(2)} /s`;
            }
        }
    }

    function pickNonOverlappingPoint(diameter: number): { x: number; y: number } {
        const rect = arenaEl?.getBoundingClientRect();
        const width = rect && rect.width > 120 ? rect.width : 520;
        const height = rect && rect.height > 120 ? rect.height : 320;
        const pad = Math.ceil(diameter / 2) + 14;
        const minDist = diameter + 18;

        for (let attempt = 0; attempt < 24; attempt++) {
            const x = pad + Math.random() * Math.max(10, width - pad * 2);
            const y = pad + Math.random() * Math.max(10, height - pad * 2);
            const tooClose = targets.some(t => Math.hypot(t.x - x, t.y - y) < minDist);
            if (!tooClose) return { x, y };
        }

        return {
            x: pad + Math.random() * Math.max(10, width - pad * 2),
            y: pad + Math.random() * Math.max(10, height - pad * 2)
        };
    }

    function createTarget(): void {
        if (!playLayer || !isRunning) return;
        const diameter = TARGET_DIAMETERS[sizeKey];
        const pos = pickNonOverlappingPoint(diameter);
        const id = nextTargetId++;

        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'ap-target';
        el.style.width = `${diameter}px`;
        el.style.height = `${diameter}px`;
        el.style.left = `${pos.x}px`;
        el.style.top = `${pos.y}px`;
        el.setAttribute('aria-label', 'Aim target');

        const angle = Math.random() * Math.PI * 2;
        const speed = mode === 'tracking' ? 115 + Math.random() * 65 : 0;

        const targetObj: ActiveTarget = {
            id,
            x: pos.x,
            y: pos.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            spawnedAt: performance.now(),
            el
        };

        el.addEventListener('pointerdown', (e: PointerEvent) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();
            handleTargetHit(targetObj);
        });

        targets.push(targetObj);
        playLayer.appendChild(el);
    }

    function handleTargetHit(target: ActiveTarget): void {
        if (!isRunning) return;
        const now = performance.now();
        const deltaMs = Math.round(now - (mode === 'micro' ? target.spawnedAt : lastHitAt || runStartedAt));
        lastHitAt = now;

        hits += 1;
        streak += 1;
        bestStreak = Math.max(bestStreak, streak);
        reactionTimesMs.push(deltaMs);

        spawnRipple(target.x, target.y, true);
        target.el.remove();
        targets = targets.filter(t => t.id !== target.id);

        if (feedbackEl) {
            feedbackEl.textContent = `✓ ${deltaMs} ms · Streak ${streak}`;
            feedbackEl.className = 'ff-feedback font-mono text-mint';
        }

        if (mode === 'micro' && hits >= MICRO_COUNT) {
            updateHud();
            finishSession(true);
            return;
        }

        createTarget();
        updateHud();
    }

    function tickTracking(now: number): void {
        if (!isRunning || mode !== 'tracking') return;
        const dt = Math.min(0.05, (now - lastFrameAt) / 1000);
        lastFrameAt = now;

        const rect = arenaEl?.getBoundingClientRect();
        const width = rect && rect.width > 120 ? rect.width : 520;
        const height = rect && rect.height > 120 ? rect.height : 320;
        const pad = Math.ceil(TARGET_DIAMETERS[sizeKey] / 2) + 8;

        for (const t of targets) {
            t.x += t.vx * dt;
            t.y += t.vy * dt;

            if (t.x < pad) {
                t.x = pad;
                t.vx = Math.abs(t.vx);
            } else if (t.x > width - pad) {
                t.x = width - pad;
                t.vx = -Math.abs(t.vx);
            }

            if (t.y < pad) {
                t.y = pad;
                t.vy = Math.abs(t.vy);
            } else if (t.y > height - pad) {
                t.y = height - pad;
                t.vy = -Math.abs(t.vy);
            }

            t.el.style.left = `${t.x}px`;
            t.el.style.top = `${t.y}px`;
        }

        rafId = window.requestAnimationFrame(tickTracking);
    }

    function finishSession(completedNormally: boolean): void {
        if (!isRunning && !completedNormally) return;
        clearLoops();
        isRunning = false;
        targets = [];
        if (playLayer) playLayer.innerHTML = '';
        playLayer?.classList.add('is-hidden');
        footerEl?.classList.add('is-hidden');
        idleView?.classList.remove('is-hidden');

        if (!completedNormally) {
            hits = 0;
            misses = 0;
            streak = 0;
            reactionTimesMs = [];
            resultsView?.classList.add('is-hidden');
            updateHud();
            return;
        }

        const totalClicks = hits + misses;
        const acc = totalClicks > 0 ? Math.round((hits / totalClicks) * 100) : 0;
        const elapsedSec = Math.max(0.5, (performance.now() - runStartedAt) / 1000);
        const avgMs =
            reactionTimesMs.length > 0
                ? Math.round(reactionTimesMs.reduce((a, b) => a + b, 0) / reactionTimesMs.length)
                : 0;
        const kps = (hits / elapsedSec).toFixed(2);

        const sizeMultiplier = sizeKey === 'small' ? 1.25 : sizeKey === 'normal' ? 1.0 : 0.85;
        const qualified = acc >= 60;
        const compositeScore = qualified
            ? Math.max(0, Math.round((hits * 100 * (acc / 100) - misses * 35) * sizeMultiplier))
            : 0;

        const state = callbacks.getState();
        const isNewPb = qualified && compositeScore > state.pbs.aimBestScore;
        if (isNewPb) {
            state.pbs.aimBestScore = compositeScore;
        }
        if (avgMs > 0 && acc >= 75 && (state.pbs.aimBestAvgMs === null || avgMs < state.pbs.aimBestAvgMs)) {
            state.pbs.aimBestAvgMs = avgMs;
        }
        callbacks.persist();
        refreshPbLabel();

        const modeLabel = mode === 'gridshot' ? 'Gridshot' : mode === 'micro' ? 'Micro-Flick' : 'Tracking';

        if (resultsView) {
            resultsView.innerHTML = `
                <div class="zm-results-header">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong style="font-size:0.92rem;">Score: ${compositeScore} (${hits} hits · ${misses} misses · ${acc}%)</strong>
                        ${isNewPb ? '<span class="pill-badge is-complete">★ NEW PERSONAL BEST</span>' : ''}
                        ${!qualified ? '<span class="pill-badge" style="color:var(--accent-rose);">Need ≥60% Accuracy (Anti-Spam)</span>' : ''}
                    </div>
                    <button type="button" class="btn-action-pill highlight" id="ap-retry-btn">Run Again</button>
                </div>
                <div class="zm-stats-quad">
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">AVG ACQUIRE</span>
                        <strong class="font-mono">${avgMs > 0 ? `${avgMs} ms` : '--'}</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">RATE (KPS)</span>
                        <strong class="font-mono">${kps} /s</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">MISSES</span>
                        <strong class="font-mono">${misses}</strong>
                    </div>
                    <div class="zm-stat-box">
                        <span class="zm-hud-k">PEAK STREAK</span>
                        <strong class="font-mono">${bestStreak}</strong>
                    </div>
                </div>
            `;
            resultsView.classList.remove('is-hidden');
            resultsView.querySelector<HTMLButtonElement>('#ap-retry-btn')?.addEventListener('click', startSession);
        }

        callbacks.onModuleComplete('aim-precision', compositeScore, `${hits} hits (${acc}% · ${modeLabel})`, isNewPb);
    }

    function startSession(): void {
        clearLoops();
        isRunning = true;
        hits = 0;
        misses = 0;
        streak = 0;
        bestStreak = 0;
        reactionTimesMs = [];
        targets = [];
        runStartedAt = performance.now();
        lastHitAt = runStartedAt;
        lastFrameAt = runStartedAt;

        startBtn?.blur();
        if (playLayer) playLayer.innerHTML = '';
        if (feedbackEl) feedbackEl.textContent = '';

        resultsView?.classList.add('is-hidden');
        idleView?.classList.add('is-hidden');
        playLayer?.classList.remove('is-hidden');
        footerEl?.classList.remove('is-hidden');

        callbacks.onModuleStart('aim-precision');

        const simultaneous = mode === 'gridshot' ? 3 : mode === 'tracking' ? 2 : 1;
        for (let i = 0; i < simultaneous; i++) {
            createTarget();
        }
        updateHud();

        if (mode === 'tracking') {
            rafId = window.requestAnimationFrame(tickTracking);
        }

        if (mode !== 'micro') {
            timerId = window.setInterval(() => {
                if (!isRunning) return;
                const elapsedSec = (performance.now() - runStartedAt) / 1000;
                updateHud();
                if (elapsedSec >= TIMED_SEC) {
                    finishSession(true);
                }
            }, 120);
        }
    }

    function syncModeUi(): void {
        if (startBtn) {
            const label =
                mode === 'gridshot'
                    ? `Start Gridshot (${TIMED_SEC}s)`
                    : mode === 'micro'
                      ? `Start Micro-Flick (${MICRO_COUNT} Targets)`
                      : `Start Moving Track (${TIMED_SEC}s)`;
            startBtn.textContent = label;
        }
        if (modeDescEl) {
            if (mode === 'gridshot') {
                modeDescEl.innerHTML =
                    '3 targets stay active at all times. Click each target cleanly—every miss drops accuracy and penalizes your score.';
            } else if (mode === 'micro') {
                modeDescEl.innerHTML =
                    '20 single targets spawn sequentially at varied distances. Measures exact acquisition latency (ms) and stopping control.';
            } else {
                modeDescEl.innerHTML =
                    'Smoothly moving targets glide across the arena. Lead the target cleanly and click without over-flicking.';
            }
        }
        updateHud();
    }

    playLayer?.addEventListener('pointerdown', (e: PointerEvent) => {
        if (!isRunning) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.target !== playLayer) return;

        misses += 1;
        streak = 0;
        const rect = playLayer.getBoundingClientRect();
        spawnRipple(e.clientX - rect.left, e.clientY - rect.top, false);
        if (feedbackEl) {
            feedbackEl.textContent = '✕ Miss (-35 pts)';
            feedbackEl.className = 'ff-feedback font-mono text-rose';
        }
        updateHud();
    });

    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (isRunning) finishSession(false);
            const selected = btn.getAttribute('data-ap-mode') as AimMode | null;
            if (!selected) return;
            mode = selected;
            modeBtns.forEach(b => {
                b.classList.toggle('active', b === btn);
            });
            syncModeUi();
        });
    });

    sizeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (isRunning) finishSession(false);
            const selected = btn.getAttribute('data-ap-size') as TargetSizeKey | null;
            if (!selected) return;
            sizeKey = selected;
            sizeBtns.forEach(b => {
                b.classList.toggle('active', b === btn);
            });
        });
    });

    startBtn?.addEventListener('click', startSession);
    abortBtn?.addEventListener('click', () => {
        finishSession(false);
    });

    refreshPbLabel();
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
            return false;
        },
        stop: (): void => {
            if (isRunning) finishSession(false);
        }
    };
}
