import template from './brainLabView.html?raw';
import { mountDualNBack } from './modules/dualNBack/dualNBack';
import { mountFlashFocus } from './modules/flashFocus/flashFocus';
import { mountReaction } from './modules/reaction/reaction';
import { mountSpatialGrid } from './modules/spatialGrid/spatialGrid';
import { mountStroop } from './modules/stroop/stroop';
import { mountWordle } from './modules/wordle/wordle';
import { mountZetamac } from './modules/zetamac/zetamac';
import { MODULE_ORDER, formatDurationMs, getTodayDateKey, loadBrainLabState, saveBrainLabState } from './storage';
import type { BrainLabState, ModuleCallbacks, ModuleId } from './types';

let isInitialized = false;

export function initBrainLab(): void {
    const stage = document.getElementById('view-tool-brainlab');
    if (!stage) return;

    if (isInitialized) return;
    isInitialized = true;

    if (!stage.hasChildNodes()) {
        stage.innerHTML = template;
    }

    const state: BrainLabState = loadBrainLabState();

    const streakBadge = document.getElementById('bl-streak-badge');
    const progressBadge = document.getElementById('bl-progress-badge');
    const timerBadge = document.getElementById('bl-circuit-timer');
    const fastestBadge = document.getElementById('bl-fastest-badge');
    const autoAdvanceCheck = document.getElementById('bl-autoadvance-check') as HTMLInputElement | null;
    const completeBanner = document.getElementById('bl-complete-banner');
    const completeSummary = document.getElementById('bl-complete-summary');

    const zmMount = document.getElementById('bl-mount-zetamac');
    const zmGuideMount = document.getElementById('bl-guide-zetamac');
    const ffMount = document.getElementById('bl-mount-flash-focus');
    const ffGuideMount = document.getElementById('bl-guide-flash-focus');
    const dnbMount = document.getElementById('bl-mount-dual-n-back');
    const dnbGuideMount = document.getElementById('bl-guide-dual-n-back');
    const sgMount = document.getElementById('bl-mount-spatial-grid');
    const sgGuideMount = document.getElementById('bl-guide-spatial-grid');
    const stMount = document.getElementById('bl-mount-stroop');
    const stGuideMount = document.getElementById('bl-guide-stroop');
    const rxMount = document.getElementById('bl-mount-reaction');
    const rxGuideMount = document.getElementById('bl-guide-reaction');
    const wdMount = document.getElementById('bl-mount-wordle');
    const wdGuideMount = document.getElementById('bl-guide-wordle');

    let circuitAnchorMs: number | null =
        state.today.circuitElapsedMs > 0 && state.today.circuitFinishedAt === null
            ? Date.now() - state.today.circuitElapsedMs
            : null;

    let zmHandle: { focusInput: () => void; stop: () => void } | null = null;
    let ffHandle: { stop: () => void } | null = null;
    let dnbHandle: { handleKey: (key: string) => boolean; stop: () => void } | null = null;
    let sgHandle: { handleKey: (key: string) => boolean; stop: () => void } | null = null;
    let stHandle: { handleKey: (key: string) => boolean; stop: () => void } | null = null;
    let rxHandle: { handleKey: (key: string) => boolean; stop: () => void } | null = null;
    let wdHandle: { handleKey: (key: string) => boolean; stop: () => void } | null = null;

    const persist = (): void => {
        saveBrainLabState(state);
    };

    const scrollToModule = (id: ModuleId): void => {
        const section = document.getElementById(`bl-section-${id}`);
        section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (id === 'zetamac') {
            window.setTimeout(() => {
                zmHandle?.focusInput();
            }, 350);
        }
    };

    const scrollToNextPending = (currentId: ModuleId): void => {
        const idx = MODULE_ORDER.indexOf(currentId);
        const ordered = [...MODULE_ORDER.slice(idx + 1), ...MODULE_ORDER.slice(0, idx)];
        const nextPending = ordered.find(id => !state.today.completed[id]);
        if (nextPending) {
            scrollToModule(nextPending);
        } else {
            stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    const syncHud = (): void => {
        const doneCount = MODULE_ORDER.filter(id => Boolean(state.today.completed[id])).length;
        const allDone = doneCount === MODULE_ORDER.length;

        if (streakBadge) streakBadge.textContent = `Streak: ${state.streakDays}d`;
        if (progressBadge) {
            progressBadge.textContent = allDone
                ? `✓ Today: ${doneCount} / ${MODULE_ORDER.length}`
                : `Today: ${doneCount} / ${MODULE_ORDER.length}`;
            progressBadge.classList.toggle('is-complete', allDone);
        }
        if (fastestBadge) {
            fastestBadge.textContent =
                state.fastestCircuitMs !== null
                    ? `Best Circuit: ${formatDurationMs(state.fastestCircuitMs)}`
                    : 'Best Circuit: --';
        }
        if (autoAdvanceCheck) {
            autoAdvanceCheck.checked = state.autoAdvance;
        }

        if (timerBadge) {
            const ms =
                circuitAnchorMs !== null && state.today.circuitFinishedAt === null
                    ? Date.now() - circuitAnchorMs
                    : state.today.circuitElapsedMs;
            timerBadge.textContent = `Circuit: ${formatDurationMs(ms)}`;
            timerBadge.classList.toggle('is-complete', allDone);
        }

        if (completeBanner && completeSummary) {
            completeBanner.classList.toggle('is-hidden', !allDone);
            if (allDone) {
                const dur = formatDurationMs(state.today.circuitElapsedMs);
                const best = state.fastestCircuitMs !== null ? formatDurationMs(state.fastestCircuitMs) : dur;
                completeSummary.textContent = `Finished in ${dur} · Best Record: ${best} · Streak: ${state.streakDays}d`;
            }
        }

        MODULE_ORDER.forEach(id => {
            const comp = state.today.completed[id];
            const isDone = Boolean(comp);

            const jumpBtn = document.getElementById(`bl-jump-${id}`);
            const statusEl = document.getElementById(`bl-status-${id}`);
            const cardBadge = document.getElementById(`bl-badge-${id}`);
            const sectionEl = document.getElementById(`bl-section-${id}`);

            jumpBtn?.classList.toggle('is-done', isDone);
            sectionEl?.classList.toggle('is-done-section', isDone);

            if (statusEl) {
                statusEl.textContent = comp ? `✓ ${comp.summary}` : 'Pending';
            }
            if (cardBadge) {
                cardBadge.textContent = comp ? `✓ ${comp.summary}` : 'Pending';
                cardBadge.classList.toggle('is-complete', isDone);
            }
        });
    };

    const callbacks: ModuleCallbacks = {
        getState: () => state,
        persist,
        onModuleStart: id => {
            if (id !== 'zetamac') zmHandle?.stop();
            if (id !== 'flash-focus') ffHandle?.stop();
            if (id !== 'dual-n-back') dnbHandle?.stop();
            if (id !== 'spatial-grid') sgHandle?.stop();
            if (id !== 'stroop') stHandle?.stop();
            if (id !== 'reaction') rxHandle?.stop();
            if (id !== 'wordle') wdHandle?.stop();

            if (state.today.circuitFinishedAt === null && circuitAnchorMs === null) {
                circuitAnchorMs = Date.now() - state.today.circuitElapsedMs;
            }
            syncHud();
        },
        onModuleComplete: (id, score, summary) => {
            state.today.completed[id] = {
                score,
                summary,
                completedAt: Date.now()
            };

            if (circuitAnchorMs !== null && state.today.circuitFinishedAt === null) {
                state.today.circuitElapsedMs = Math.max(1000, Date.now() - circuitAnchorMs);
            }

            const allDone = MODULE_ORDER.every(m => Boolean(state.today.completed[m]));
            if (allDone && state.today.circuitFinishedAt === null) {
                state.today.circuitFinishedAt = Date.now();
                circuitAnchorMs = null;

                if (state.fastestCircuitMs === null || state.today.circuitElapsedMs < state.fastestCircuitMs) {
                    state.fastestCircuitMs = state.today.circuitElapsedMs;
                }

                const todayKey = getTodayDateKey();
                if (state.lastCompletedDate !== todayKey) {
                    state.streakDays += 1;
                    state.lastCompletedDate = todayKey;
                }
            }

            persist();
            syncHud();

            if (state.autoAdvance) {
                window.setTimeout(() => {
                    scrollToNextPending(id);
                }, 1250);
            }
        }
    };

    if (zmMount && zmGuideMount) {
        zmHandle = mountZetamac(zmMount, zmGuideMount, callbacks);
    }
    if (ffMount && ffGuideMount) {
        ffHandle = mountFlashFocus(ffMount, ffGuideMount, callbacks);
    }
    if (dnbMount && dnbGuideMount) {
        dnbHandle = mountDualNBack(dnbMount, dnbGuideMount, callbacks);
    }
    if (sgMount && sgGuideMount) {
        sgHandle = mountSpatialGrid(sgMount, sgGuideMount, callbacks);
    }
    if (stMount && stGuideMount) {
        stHandle = mountStroop(stMount, stGuideMount, callbacks);
    }
    if (rxMount && rxGuideMount) {
        rxHandle = mountReaction(rxMount, rxGuideMount, callbacks);
    }
    if (wdMount && wdGuideMount) {
        wdHandle = mountWordle(wdMount, wdGuideMount, callbacks);
    }

    stage.querySelectorAll<HTMLButtonElement>('[data-jump]').forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-jump') as ModuleId | null;
            if (target) scrollToModule(target);
        });
    });

    document.getElementById('bl-back-top-btn')?.addEventListener('click', () => {
        stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    autoAdvanceCheck?.addEventListener('change', () => {
        state.autoAdvance = autoAdvanceCheck.checked;
        persist();
    });

    stage.querySelectorAll<HTMLButtonElement>('[data-guide-target]').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-guide-target');
            if (!targetId) return;
            const body = document.getElementById(targetId);
            const chevron = btn.querySelector<HTMLElement>('.bl-chevron');
            if (!body) return;
            const hidden = body.classList.toggle('is-hidden');
            if (chevron) chevron.textContent = hidden ? '▸' : '▾';
        });
    });

    window.addEventListener('keydown', (e: KeyboardEvent) => {
        if (stage.style.display === 'none' || e.repeat) return;
        if (
            e.target instanceof HTMLInputElement ||
            e.target instanceof HTMLTextAreaElement ||
            e.target instanceof HTMLSelectElement
        ) {
            return;
        }
        if (e.ctrlKey || e.metaKey || e.altKey) return;

        const handled =
            (dnbHandle?.handleKey(e.key) ?? false) ||
            (sgHandle?.handleKey(e.key) ?? false) ||
            (stHandle?.handleKey(e.key) ?? false) ||
            (rxHandle?.handleKey(e.key) ?? false) ||
            (wdHandle?.handleKey(e.key) ?? false);

        if (handled) {
            e.preventDefault();
        }
    });

    window.setInterval(() => {
        if (stage.style.display === 'none') return;
        if (circuitAnchorMs !== null && state.today.circuitFinishedAt === null && timerBadge) {
            const elapsed = Date.now() - circuitAnchorMs;
            state.today.circuitElapsedMs = elapsed;
            timerBadge.textContent = `Circuit: ${formatDurationMs(elapsed)}`;
        }
    }, 1000);

    syncHud();
}
