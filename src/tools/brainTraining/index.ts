import template from './brainTrainingView.html?raw';
import { localDateKey } from '../../core/dates';
import { escapeHtml, scrollBehavior } from '../../core/dom';
import { isSpaceOnButton } from '../../core/focus';
import { jumpTo } from '../../core/sectionRail';
import { confetti } from '../codingFlashcards/confetti';
import { mountAimPrecision } from './modules/aimPrecision/aimPrecision';
import { mountDualNBack } from './modules/dualNBack/dualNBack';
import { mountFlashFocus } from './modules/flashFocus/flashFocus';
import { mountLogic } from './modules/logic/logic';
import { mountReaction } from './modules/reaction/reaction';
import { mountSpatialGrid } from './modules/spatialGrid/spatialGrid';
import { mountStroop } from './modules/stroop/stroop';
import { mountTypeRacer } from './modules/typeRacer/typeRacer';
import { mountWordle } from './modules/wordle/wordle';
import { mountZetamac } from './modules/zetamac/zetamac';
import { proGuideHtml } from './proGuides';
import {
    BRAIN_TRAINING_STORAGE_KEY,
    MODULE_ORDER,
    formatDurationMs,
    loadBrainTrainingState,
    rollOverDay,
    saveBrainTrainingState
} from './storage';
import type { BrainTrainingState, ModuleCallbacks, ModuleId } from './types';
import './brainTraining.css';
const MODULE_LABELS: Record<ModuleId, string> = {
    zetamac: '01 · Zetamac',
    'flash-focus': '02 · Flash Focus',
    'dual-n-back': '03 · Dual N-Back',
    'spatial-grid': '04 · Spatial Grid',
    stroop: '05 · Stroop',
    reaction: '06 · Reaction',
    wordle: '07 · Wordle',
    logic: '08 · Logic',
    'aim-precision': '09 · Aim Precision',
    'type-racer': '10 · TypeRacer'
};

interface StandardDrillHandle {
    focusStart: () => void;
    start: () => void;
    isActive: () => boolean;
    handleKey: (key: string) => boolean;
    stop: () => void;
}

export function initBrainTraining(stage: HTMLElement): void {
    stage.innerHTML = template;

    const state: BrainTrainingState = loadBrainTrainingState();

    const streakBadge = document.getElementById('bt-streak-badge');
    const progressBadge = document.getElementById('bt-progress-badge');
    const timerBadge = document.getElementById('bt-circuit-timer');
    const fastestBadge = document.getElementById('bt-fastest-badge');
    const highscoresBtn = document.getElementById('bt-highscores-btn');
    const highscoresPanel = document.getElementById('bt-highscores-panel');
    const hsMetaEl = document.getElementById('bt-hc-meta');
    const hsGridEl = document.getElementById('bt-hc-grid');
    const closeHsBtn = document.getElementById('bt-close-hc-btn');
    const dailyRunBtn = document.getElementById('bt-daily-run-btn');
    const dailyStatusPill = document.getElementById('bt-daily-status-pill');
    const completeBanner = document.getElementById('bt-complete-banner');
    const completeSummary = document.getElementById('bt-complete-summary');
    const summaryGrid = document.getElementById('bt-summary-grid');
    const resetTodayBtn = document.getElementById('bt-reset-today-btn');
    const resetTodayTopBtn = document.getElementById('bt-reset-today-top-btn');

    const zmMount = document.getElementById('bt-mount-zetamac');
    const zmGuideMount = document.getElementById('bt-guide-zetamac');
    const ffMount = document.getElementById('bt-mount-flash-focus');
    const ffGuideMount = document.getElementById('bt-guide-flash-focus');
    const dnbMount = document.getElementById('bt-mount-dual-n-back');
    const dnbGuideMount = document.getElementById('bt-guide-dual-n-back');
    const sgMount = document.getElementById('bt-mount-spatial-grid');
    const sgGuideMount = document.getElementById('bt-guide-spatial-grid');
    const stMount = document.getElementById('bt-mount-stroop');
    const stGuideMount = document.getElementById('bt-guide-stroop');
    const rxMount = document.getElementById('bt-mount-reaction');
    const rxGuideMount = document.getElementById('bt-guide-reaction');
    const wdMount = document.getElementById('bt-mount-wordle');
    const wdGuideMount = document.getElementById('bt-guide-wordle');
    const lgMount = document.getElementById('bt-mount-logic');
    const lgGuideMount = document.getElementById('bt-guide-logic');
    const apMount = document.getElementById('bt-mount-aim-precision');
    const apGuideMount = document.getElementById('bt-guide-aim-precision');
    const trMount = document.getElementById('bt-mount-type-racer');
    const trGuideMount = document.getElementById('bt-guide-type-racer');

    /** When the circuit under way would have begun without breaks; null when none is. */
    const circuitAnchor = (): number | null =>
        state.today.circuitElapsedMs > 0 && state.today.circuitFinishedAt === null
            ? Date.now() - state.today.circuitElapsedMs
            : null;

    const runCtrl = {
        dailyRunActive: false,
        highscoresOpen: false,
        currentModuleId: 'zetamac' as ModuleId,
        advanceTimer: undefined as number | undefined,
        circuitAnchorMs: circuitAnchor()
    };

    let zmHandle: { focusInput: () => void; start: () => void; isActive: () => boolean; stop: () => void } | null =
        null;
    let ffHandle: StandardDrillHandle | null = null;
    let dnbHandle: StandardDrillHandle | null = null;
    let sgHandle: StandardDrillHandle | null = null;
    let stHandle: StandardDrillHandle | null = null;
    let rxHandle: StandardDrillHandle | null = null;
    let wdHandle: {
        activate: () => void;
        isActive: () => boolean;
        handleKey: (key: string) => boolean;
        stop: () => void;
    } | null = null;
    let lgHandle: StandardDrillHandle | null = null;
    let apHandle: StandardDrillHandle | null = null;
    let trHandle: { focusInput: (startGauntlet?: boolean) => void; isActive: () => boolean; stop: () => void } | null =
        null;

    const persist = (): void => {
        saveBrainTrainingState(state);
    };

    const isAnyGameRunning = (): boolean => {
        return Boolean(
            zmHandle?.isActive() ||
            ffHandle?.isActive() ||
            dnbHandle?.isActive() ||
            sgHandle?.isActive() ||
            stHandle?.isActive() ||
            rxHandle?.isActive() ||
            wdHandle?.isActive() ||
            lgHandle?.isActive() ||
            apHandle?.isActive() ||
            trHandle?.isActive()
        );
    };

    const getDetailedPbLabel = (id: ModuleId): string => {
        const pbs = state.pbs;
        switch (id) {
            case 'zetamac': {
                const names = { warmup: 'Beginner', classic: 'Standard', quant: 'Pro', custom: 'Custom' };
                const entries = Object.entries(names)
                    .filter(([key]) => (pbs.zetamacByPreset[key] ?? 0) > 0)
                    .map(([key, name]) => `${name}: ${pbs.zetamacByPreset[key]}`);
                return entries.length > 0 ? entries.join(' · ') : '--';
            }
            case 'flash-focus':
                return pbs.flashFocusBestMs !== null ? `${pbs.flashFocusBestMs} ms` : '--';
            case 'dual-n-back':
                return `${pbs.dualNBackMaxN}-Back (${pbs.dualNBackBestAcc}%)`;
            case 'spatial-grid':
                return pbs.spatialGridMax > 0 ? `Span ${pbs.spatialGridMax}` : '--';
            case 'stroop':
                return pbs.stroopBest > 0 ? `${pbs.stroopBest} pts` : '--';
            case 'reaction':
                return pbs.reactionBestMedianMs !== null ? `${pbs.reactionBestMedianMs} ms` : '--';
            case 'wordle':
                return `${pbs.wordleWins} wins · Streak ${pbs.wordleStreak}d`;
            case 'logic': {
                const best = pbs.logicBest['daily'];
                return best ? `${best} pts` : '--';
            }
            case 'aim-precision': {
                if (pbs.aimBestScore <= 0) return '--';
                const msPart = pbs.aimBestAvgMs !== null ? ` · ${pbs.aimBestAvgMs}ms` : '';
                return `${pbs.aimBestScore} pts${msPart}`;
            }
            case 'type-racer': {
                const m = pbs.typeRacerBestByMode;
                const parts = [
                    m.english ? `Eng ${m.english}` : '',
                    m.code ? `Code ${m.code}` : '',
                    m.cli ? `CLI ${m.cli}` : '',
                    m.punctuation ? `Punct ${m.punctuation}` : ''
                ].filter(Boolean);
                if (parts.length > 0) return `${parts.join(' | ')} WPM`;
                return pbs.typeRacerBestWpm > 0 ? `${pbs.typeRacerBestWpm} WPM` : '--';
            }
        }
    };

    const focusModule = (id: ModuleId): void => {
        switch (id) {
            case 'zetamac':
                zmHandle?.focusInput();
                break;
            case 'flash-focus':
                ffHandle?.focusStart();
                break;
            case 'dual-n-back':
                dnbHandle?.focusStart();
                break;
            case 'spatial-grid':
                sgHandle?.focusStart();
                break;
            case 'stroop':
                stHandle?.focusStart();
                break;
            case 'reaction':
                rxHandle?.focusStart();
                break;
            case 'wordle':
                wdHandle?.activate();
                break;
            case 'logic':
                lgHandle?.focusStart();
                break;
            case 'aim-precision':
                apHandle?.focusStart();
                break;
            case 'type-racer':
                trHandle?.focusInput(runCtrl.dailyRunActive);
                break;
        }
    };

    const startModule = (id: ModuleId): void => {
        ensureModuleMounted(id);
        switch (id) {
            case 'zetamac':
                zmHandle?.start();
                break;
            case 'flash-focus':
                ffHandle?.start();
                break;
            case 'dual-n-back':
                dnbHandle?.start();
                break;
            case 'spatial-grid':
                sgHandle?.start();
                break;
            case 'stroop':
                stHandle?.start();
                break;
            case 'reaction':
                rxHandle?.start();
                break;
            case 'wordle':
                wdHandle?.activate();
                break;
            case 'logic':
                lgHandle?.start();
                break;
            case 'aim-precision':
                apHandle?.start();
                break;
            case 'type-racer':
                trHandle?.focusInput(runCtrl.dailyRunActive);
                break;
        }
    };

    const setActiveHighlight = (activeId: ModuleId): void => {
        runCtrl.currentModuleId = activeId;
        MODULE_ORDER.forEach(id => {
            document.getElementById(`bt-rail-${id}`)?.classList.toggle('is-in-view', id === activeId);
            document.getElementById(`bt-section-${id}`)?.classList.toggle('is-armed', id === activeId);
        });
    };

    const scrollToModule = (id: ModuleId): void => {
        ensureModuleMounted(id);
        setActiveHighlight(id);
        const section = document.getElementById(`bt-section-${id}`);
        if (section) jumpTo(section, id === MODULE_ORDER[MODULE_ORDER.length - 1]);
        focusModule(id);
        window.setTimeout(() => {
            focusModule(id);
        }, 380);
    };

    const scrollToNextPending = (currentId: ModuleId | null): void => {
        const ordered =
            currentId === null
                ? MODULE_ORDER
                : [
                      ...MODULE_ORDER.slice(MODULE_ORDER.indexOf(currentId) + 1),
                      ...MODULE_ORDER.slice(0, MODULE_ORDER.indexOf(currentId))
                  ];
        const nextPending = ordered.find(id => !state.today.completed[id]);
        if (nextPending) {
            scrollToModule(nextPending);
        } else {
            stage.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
        }
    };

    const buildScoreCardsHtml = (): string => {
        return MODULE_ORDER.map((id, index) => {
            const comp = state.today.completed[id];
            return `
                <div class="bt-summary-card${comp ? ' is-done' : ''}" style="--hue: ${index * 36}">
                    <span class="bt-summary-name font-mono">${MODULE_LABELS[id]}</span>
                    <strong class="bt-summary-score font-mono">${comp ? escapeHtml(comp.summary) : 'Not run today'}</strong>
                    <span class="bt-summary-pb font-mono">PB: ${escapeHtml(getDetailedPbLabel(id))}</span>
                </div>
            `;
        }).join('');
    };

    const renderHighscoresPanel = (): void => {
        if (!highscoresPanel || !hsGridEl) return;
        highscoresPanel.classList.toggle('is-hidden', !runCtrl.highscoresOpen);
        if (highscoresBtn) {
            highscoresBtn.textContent = runCtrl.highscoresOpen ? 'Highscores ▴' : 'Highscores ▾';
        }
        if (!runCtrl.highscoresOpen) return;

        if (hsMetaEl) {
            const best = state.fastestCircuitMs !== null ? formatDurationMs(state.fastestCircuitMs) : '--';
            hsMetaEl.textContent = `Best ${MODULE_ORDER.length}/${MODULE_ORDER.length} Circuit: ${best} · Streak: ${state.streakDays}d`;
        }
        hsGridEl.innerHTML = buildScoreCardsHtml();
    };

    const syncHud = (): void => {
        const doneCount = MODULE_ORDER.filter(id => Boolean(state.today.completed[id])).length;
        const allDone = doneCount === MODULE_ORDER.length;

        if (streakBadge) streakBadge.textContent = `${state.streakDays}d`;
        document.getElementById('bt-streak-tile')?.classList.toggle('is-complete', state.streakDays > 0);
        document
            .getElementById('bt-today-tile')
            ?.style.setProperty('--progress', `${(doneCount / MODULE_ORDER.length) * 100}%`);
        document.getElementById('bt-today-tile')?.classList.toggle('is-complete', allDone);
        if (progressBadge) {
            progressBadge.textContent = allDone
                ? `✓ ${doneCount} / ${MODULE_ORDER.length}`
                : `${doneCount} / ${MODULE_ORDER.length}`;
            progressBadge.classList.toggle('is-complete', allDone);
        }
        if (fastestBadge) {
            fastestBadge.textContent =
                state.fastestCircuitMs !== null ? formatDurationMs(state.fastestCircuitMs) : '--';
        }

        if (dailyRunBtn) {
            if (runCtrl.dailyRunActive) {
                dailyRunBtn.textContent = 'Stop Daily Run';
                dailyRunBtn.classList.add('is-active');
            } else if (allDone) {
                dailyRunBtn.textContent = `View ${MODULE_ORDER.length}/${MODULE_ORDER.length} Scorecard`;
                dailyRunBtn.classList.remove('is-active');
            } else if (doneCount > 0) {
                dailyRunBtn.textContent = `Resume Daily Run (${doneCount}/${MODULE_ORDER.length})`;
                dailyRunBtn.classList.remove('is-active');
            } else {
                dailyRunBtn.textContent = 'Start Daily Run';
                dailyRunBtn.classList.remove('is-active');
            }
        }

        if (dailyStatusPill) {
            dailyStatusPill.classList.toggle('is-hidden', !runCtrl.dailyRunActive);
        }

        if (timerBadge) {
            const ms =
                runCtrl.circuitAnchorMs !== null && state.today.circuitFinishedAt === null
                    ? Date.now() - runCtrl.circuitAnchorMs
                    : state.today.circuitElapsedMs;
            timerBadge.textContent = formatDurationMs(ms);
            timerBadge.classList.toggle('is-complete', allDone);
        }

        if (completeBanner && completeSummary && summaryGrid) {
            completeBanner.classList.toggle('is-hidden', !allDone);
            if (allDone) {
                const dur = formatDurationMs(state.today.circuitElapsedMs);
                const best = state.fastestCircuitMs !== null ? formatDurationMs(state.fastestCircuitMs) : dur;
                completeSummary.textContent = `Finished in ${dur} · Best Circuit: ${best} · Streak: ${state.streakDays}d`;
                summaryGrid.innerHTML = buildScoreCardsHtml();
            }
        }

        renderHighscoresPanel();

        MODULE_ORDER.forEach(id => {
            const comp = state.today.completed[id];
            const isDone = Boolean(comp);

            const railBtn = document.getElementById(`bt-rail-${id}`);
            const cardBadge = document.getElementById(`bt-badge-${id}`);
            const sectionEl = document.getElementById(`bt-section-${id}`);

            railBtn?.classList.toggle('is-done', isDone);
            sectionEl?.classList.toggle('is-done-section', isDone);

            if (cardBadge) {
                cardBadge.textContent = comp ? `✓ ${comp.summary}` : '';
                cardBadge.classList.toggle('is-complete', isDone);
            }
        });
    };

    /** Left open past midnight: what is played from now on belongs to the new day. */
    const checkNewDay = (): void => {
        if (!rollOverDay(state)) return;
        runCtrl.circuitAnchorMs = null;
        persist();
        syncHud();
    };

    const callbacks: ModuleCallbacks = {
        getState: () => state,
        persist,
        onModuleStart: id => {
            checkNewDay();
            setActiveHighlight(id);
            window.clearTimeout(runCtrl.advanceTimer);
            if (id !== 'zetamac') zmHandle?.stop();
            if (id !== 'flash-focus') ffHandle?.stop();
            if (id !== 'dual-n-back') dnbHandle?.stop();
            if (id !== 'spatial-grid') sgHandle?.stop();
            if (id !== 'stroop') stHandle?.stop();
            if (id !== 'reaction') rxHandle?.stop();
            if (id !== 'wordle') wdHandle?.stop();
            if (id !== 'logic') lgHandle?.stop();
            if (id !== 'aim-precision') apHandle?.stop();
            if (id !== 'type-racer') trHandle?.stop();

            if (state.today.circuitFinishedAt === null && runCtrl.circuitAnchorMs === null) {
                runCtrl.circuitAnchorMs = Date.now() - state.today.circuitElapsedMs;
            }
            syncHud();
        },
        onModuleComplete: (id, score, summary) => {
            checkNewDay();
            const firstToday = !state.today.completed[id];
            state.today.completed[id] = {
                score,
                summary,
                completedAt: Date.now()
            };

            if (runCtrl.circuitAnchorMs !== null && state.today.circuitFinishedAt === null) {
                state.today.circuitElapsedMs = Math.max(1000, Date.now() - runCtrl.circuitAnchorMs);
            }

            const allDone = MODULE_ORDER.every(m => Boolean(state.today.completed[m]));
            if (allDone && state.today.circuitFinishedAt === null) {
                state.today.circuitFinishedAt = Date.now();
                runCtrl.circuitAnchorMs = null;

                if (state.fastestCircuitMs === null || state.today.circuitElapsedMs < state.fastestCircuitMs) {
                    state.fastestCircuitMs = state.today.circuitElapsedMs;
                }

                const todayKey = localDateKey();
                if (state.lastCompletedDate !== todayKey) {
                    state.streakDays += 1;
                    state.lastCompletedDate = todayKey;
                }
            }

            const shouldAutoAdvance = runCtrl.dailyRunActive;
            if (allDone) {
                runCtrl.dailyRunActive = false;
            }

            persist();
            syncHud();
            // Only for completing all ten; a replay is not a new win
            if (firstToday && allDone) confetti(300);

            if (shouldAutoAdvance) {
                window.clearTimeout(runCtrl.advanceTimer);
                runCtrl.advanceTimer = window.setTimeout(() => {
                    if (allDone) {
                        stage.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
                    } else if (runCtrl.dailyRunActive) {
                        scrollToNextPending(id);
                    }
                }, 1250);
            }
        }
    };

    const mountedModules = new Set<ModuleId>();

    const ensureModuleMounted = (id: ModuleId): void => {
        if (mountedModules.has(id)) return;
        mountedModules.add(id);

        if (id === 'zetamac' && zmMount && zmGuideMount) zmHandle = mountZetamac(zmMount, zmGuideMount, callbacks);
        else if (id === 'flash-focus' && ffMount && ffGuideMount)
            ffHandle = mountFlashFocus(ffMount, ffGuideMount, callbacks);
        else if (id === 'dual-n-back' && dnbMount && dnbGuideMount)
            dnbHandle = mountDualNBack(dnbMount, dnbGuideMount, callbacks);
        else if (id === 'spatial-grid' && sgMount && sgGuideMount)
            sgHandle = mountSpatialGrid(sgMount, sgGuideMount, callbacks);
        else if (id === 'stroop' && stMount && stGuideMount) stHandle = mountStroop(stMount, stGuideMount, callbacks);
        else if (id === 'reaction' && rxMount && rxGuideMount)
            rxHandle = mountReaction(rxMount, rxGuideMount, callbacks);
        else if (id === 'wordle' && wdMount && wdGuideMount) wdHandle = mountWordle(wdMount, wdGuideMount, callbacks);
        else if (id === 'logic' && lgMount && lgGuideMount) lgHandle = mountLogic(lgMount, lgGuideMount, callbacks);
        else if (id === 'aim-precision' && apMount && apGuideMount)
            apHandle = mountAimPrecision(apMount, apGuideMount, callbacks);
        else if (id === 'type-racer' && trMount && trGuideMount)
            trHandle = mountTypeRacer(trMount, trGuideMount, callbacks);
        document.getElementById(`bt-guide-${id}`)?.insertAdjacentHTML('afterbegin', proGuideHtml(id));
    };

    // Mount top visible drills immediately; stage below-the-fold drills across 2 frames
    ensureModuleMounted('zetamac');
    ensureModuleMounted('flash-focus');
    ensureModuleMounted('dual-n-back');

    requestAnimationFrame(() => {
        ensureModuleMounted('spatial-grid');
        ensureModuleMounted('stroop');
        ensureModuleMounted('reaction');
        requestAnimationFrame(() => {
            ensureModuleMounted('wordle');
            ensureModuleMounted('logic');
            ensureModuleMounted('aim-precision');
            ensureModuleMounted('type-racer');
        });
    });

    highscoresBtn?.addEventListener('click', () => {
        runCtrl.highscoresOpen = !runCtrl.highscoresOpen;
        renderHighscoresPanel();
    });

    closeHsBtn?.addEventListener('click', () => {
        runCtrl.highscoresOpen = false;
        renderHighscoresPanel();
    });

    dailyRunBtn?.addEventListener('click', () => {
        const allDone = MODULE_ORDER.every(id => Boolean(state.today.completed[id]));
        if (allDone) {
            runCtrl.dailyRunActive = false;
            syncHud();
            stage.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
            return;
        }

        if (runCtrl.dailyRunActive) {
            runCtrl.dailyRunActive = false;
            window.clearTimeout(runCtrl.advanceTimer);
            syncHud();
            return;
        }

        runCtrl.dailyRunActive = true;
        if (state.today.circuitFinishedAt === null && runCtrl.circuitAnchorMs === null) {
            runCtrl.circuitAnchorMs = Date.now() - state.today.circuitElapsedMs;
        }
        syncHud();
        scrollToNextPending(null);
    });

    const handleResetToday = (): void => {
        if (
            !confirm("Reset today's circuit progress? Wordle stays as played, and Personal Bests and Streak stay safe.")
        ) {
            return;
        }
        window.clearTimeout(runCtrl.advanceTimer);
        runCtrl.dailyRunActive = false;
        runCtrl.circuitAnchorMs = null;
        // The daily word is already known once played, so its result survives a reset
        const { wordle } = state.today.completed;
        state.today.completed = wordle ? { wordle } : {};
        state.today.circuitElapsedMs = 0;
        state.today.circuitFinishedAt = null;
        persist();
        syncHud();
    };

    resetTodayBtn?.addEventListener('click', handleResetToday);
    resetTodayTopBtn?.addEventListener('click', handleResetToday);

    stage.querySelectorAll<HTMLButtonElement>('[data-jump]').forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-jump') as ModuleId | null;
            if (target) scrollToModule(target);
        });
    });

    stage.querySelectorAll<HTMLButtonElement>('[data-guide-target]').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-guide-target');
            if (!targetId) return;
            const body = document.getElementById(targetId);
            const chevron = btn.querySelector<HTMLElement>('.bt-chevron');
            if (!body) return;
            const hidden = body.classList.toggle('is-hidden');
            if (chevron) chevron.textContent = hidden ? '▸' : '▾';
        });
    });

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(
            entries => {
                if (isAnyGameRunning()) return;
                for (const entry of entries) {
                    if (entry.isIntersecting) {
                        const modId = entry.target.id.replace('bt-section-', '') as ModuleId;
                        setActiveHighlight(modId);
                    }
                }
            },
            { rootMargin: '-35% 0px -50% 0px', threshold: 0.01 }
        );
        MODULE_ORDER.forEach(id => {
            const sec = document.getElementById(`bt-section-${id}`);
            if (sec) observer.observe(sec);
        });
    }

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
        if (!isAnyGameRunning() && isSpaceOnButton(e)) return;

        if (e.key === ' ' || e.code === 'Space') {
            e.preventDefault();
        }

        const handled =
            (ffHandle?.handleKey(e.key) ?? false) ||
            (dnbHandle?.handleKey(e.key) ?? false) ||
            (sgHandle?.handleKey(e.key) ?? false) ||
            (stHandle?.handleKey(e.key) ?? false) ||
            (rxHandle?.handleKey(e.key) ?? false) ||
            (wdHandle?.handleKey(e.key) ?? false) ||
            (lgHandle?.handleKey(e.key) ?? false) ||
            (apHandle?.handleKey(e.key) ?? false);

        if (handled) {
            e.preventDefault();
            return;
        }

        // Auto-activate Wordle if user is looking at Wordle and starts typing letters
        if (!isAnyGameRunning() && runCtrl.currentModuleId === 'wordle' && /^[a-zA-ZåäöÅÄÖ]$/.test(e.key)) {
            wdHandle?.activate();
            if (wdHandle?.handleKey(e.key)) {
                e.preventDefault();
                return;
            }
        }

        // Pressing Enter starts the currently armed drill directly (unless focused on a nav/tool button)
        if (e.key === 'Enter' && !isAnyGameRunning()) {
            const el = e.target as HTMLElement | null;
            const isUiControl =
                el instanceof HTMLAnchorElement ||
                (el instanceof HTMLButtonElement && !el.id.endsWith('-start-btn') && !el.id.endsWith('-retry-btn'));
            if (!isUiControl) {
                e.preventDefault();
                startModule(runCtrl.currentModuleId);
            }
        }
    });

    window.setInterval(() => {
        if (stage.style.display === 'none') return;
        if (!isAnyGameRunning()) checkNewDay();
        if (runCtrl.circuitAnchorMs !== null && state.today.circuitFinishedAt === null && timerBadge) {
            const elapsed = Date.now() - runCtrl.circuitAnchorMs;
            state.today.circuitElapsedMs = elapsed;
            timerBadge.textContent = formatDurationMs(elapsed);
        }
    }, 1000);

    // Saved in another tab: without its scores, the next save here would undo them
    window.addEventListener('storage', e => {
        if (e.key !== BRAIN_TRAINING_STORAGE_KEY) return;
        Object.assign(state, loadBrainTrainingState());
        runCtrl.circuitAnchorMs = circuitAnchor();
        syncHud();
    });

    setActiveHighlight('zetamac');
    syncHud();
}
