import { localDateKey } from '../../../core/dates';
import { readJson, writeJson } from '../../../core/storage';

const WATER_STORAGE_KEY = 'everything:water:v1';
const DISPLAY_GLASS_COUNT = 8;
const MAX_ML = 10000; // caps both the goal and the day's total

interface WaterState {
    date: string;
    goalMl: number;
    pours: number[];
}

function buildGlassSvg(fillPct: number, glassIdx: number, isGoalDone: boolean): string {
    const clamped = Math.max(0, Math.min(100, fillPct));
    const liquidHeight = (clamped / 100) * 28.5;
    const liquidY = 33 - liquidHeight;
    const clipId = `wg-clip-${glassIdx}`;
    const fillColor = isGoalDone ? 'rgba(52, 211, 153, 0.72)' : 'rgba(147, 197, 253, 0.72)';
    const meniscusColor = isGoalDone ? 'rgba(167, 243, 208, 0.95)' : 'rgba(224, 242, 254, 0.95)';

    return `
        <svg class="water-glass-svg" viewBox="0 0 28 36" aria-hidden="true">
            <defs>
                <clipPath id="${clipId}">
                    <path d="M4.8 4.5 L23.2 4.5 L21 32.5 Q20.8 33.5 19.3 33.5 L8.7 33.5 Q7.2 33.5 7 32.5 Z" />
                </clipPath>
            </defs>
            <g clip-path="url(#${clipId})">
                <rect x="0" y="0" width="28" height="36" fill="currentColor" fill-opacity="0.04" />
                ${
                    clamped > 0
                        ? `<rect x="3" y="${liquidY.toFixed(1)}" width="22" height="${(liquidHeight + 1).toFixed(1)}" fill="${fillColor}" />
                           <line x1="4" y1="${liquidY.toFixed(1)}" x2="24" y2="${liquidY.toFixed(1)}" stroke="${meniscusColor}" stroke-width="1.2" />`
                        : ''
                }
            </g>
            <path
                d="M4 3.5 L24 3.5 L21.5 32.8 Q21.3 34.5 19.5 34.5 L8.5 34.5 Q6.7 34.5 6.5 32.8 Z"
                fill="none"
                stroke="currentColor"
                stroke-opacity="${clamped >= 100 ? '0.7' : '0.34'}"
                stroke-width="1.3"
                stroke-linejoin="round"
            />
            <line x1="7.5" y1="7" x2="8.8" y2="29" stroke="currentColor" stroke-opacity="0.28" stroke-width="1" stroke-linecap="round" />
        </svg>
    `;
}

export function initWater(): () => void {
    const goalInput = document.getElementById('water-goal-input') as HTMLInputElement | null;
    const progressBadge = document.getElementById('water-progress-badge');
    const btn330 = document.getElementById('water-add-330');
    const btn500 = document.getElementById('water-add-500');
    const undoBtn = document.getElementById('water-undo-btn');
    const glassesGrid = document.getElementById('water-glasses-grid');

    const loadState = (): WaterState => {
        const today = localDateKey();
        const fallback: WaterState = { date: today, goalMl: 4000, pours: [] };
        const parsed = readJson(WATER_STORAGE_KEY);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return fallback;
        const rec = parsed as Partial<WaterState>;
        const goalMl =
            typeof rec.goalMl === 'number' && Number.isFinite(rec.goalMl)
                ? Math.max(500, Math.min(MAX_ML, rec.goalMl))
                : 4000;
        const pours =
            rec.date === today && Array.isArray(rec.pours)
                ? rec.pours.filter((n): n is number => typeof n === 'number' && n > 0)
                : [];
        return { date: today, goalMl, pours };
    };

    const state = loadState();

    const persist = (): void => {
        writeJson(WATER_STORAGE_KEY, state);
    };

    const syncMidnightReset = (): void => {
        const today = localDateKey();
        if (state.date !== today) {
            state.date = today;
            state.pours = [];
            persist();
        }
    };

    /** Liters with at most two decimals, so whole numbers read as just "4" */
    const formatLiters = (ml: number): string => String(Number((ml / 1000).toFixed(2)));

    const render = (): void => {
        syncMidnightReset();

        const consumedMl = state.pours.reduce((sum, ml) => sum + ml, 0);
        const isGoalDone = consumedMl >= state.goalMl;

        if (goalInput && document.activeElement !== goalInput) goalInput.value = formatLiters(state.goalMl);
        if (undoBtn) undoBtn.hidden = state.pours.length === 0;

        if (progressBadge) {
            const amount = `${formatLiters(consumedMl)} / ${formatLiters(state.goalMl)} L`;
            progressBadge.textContent = isGoalDone ? `✓ ${amount}` : amount;
            progressBadge.classList.toggle('is-complete', isGoalDone);
        }

        if (!glassesGrid) return;
        const unitMl = state.goalMl / DISPLAY_GLASS_COUNT;
        const pourMl = Math.ceil(unitMl);
        glassesGrid.innerHTML = '';

        // In-memory container: renders all 8 glasses in 1 DOM operation
        const fragment = document.createDocumentFragment();

        for (let i = 0; i < DISPLAY_GLASS_COUNT; i++) {
            const slotStartMl = i * unitMl;
            const filledInSlot = Math.max(0, Math.min(unitMl, consumedMl - slotStartMl));
            const pct = unitMl > 0 ? (filledInSlot / unitMl) * 100 : 100;

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `water-glass-btn ${pct >= 100 ? 'is-drunk' : pct > 0 ? 'is-partial' : ''}`;
            btn.title =
                pct >= 100
                    ? `Glass ${i + 1} (${Math.round(unitMl)}ml) full · Click to undo last pour`
                    : `Glass ${i + 1} (${Math.round(filledInSlot)}/${Math.round(unitMl)}ml) · Click to drink +${(unitMl / 1000).toFixed(2)}L`;
            btn.setAttribute('aria-label', btn.title);
            btn.innerHTML = buildGlassSvg(pct, i, isGoalDone);

            btn.addEventListener('click', (): void => {
                if (pct >= 100 && state.pours.length > 0) {
                    state.pours.pop();
                    persist();
                    render();
                } else {
                    addPour(pourMl);
                }
            });

            fragment.appendChild(btn);
        }

        glassesGrid.appendChild(fragment);
    };

    const addPour = (ml: number): void => {
        syncMidnightReset();
        const room = MAX_ML - state.pours.reduce((sum, pour) => sum + pour, 0);
        if (room <= 0) return;
        state.pours.push(Math.min(ml, room));
        persist();
        render();
    };

    btn330?.addEventListener('click', (): void => {
        addPour(330);
    });

    btn500?.addEventListener('click', (): void => {
        addPour(500);
    });

    undoBtn?.addEventListener('click', (): void => {
        if (state.pours.length === 0) return;
        state.pours.pop();
        persist();
        render();
    });

    goalInput?.addEventListener('change', (): void => {
        const val = parseFloat(goalInput.value);
        if (Number.isFinite(val)) {
            state.goalMl = Math.round(Math.max(500, Math.min(MAX_ML, val * 1000)));
            persist();
        }
        // Written even while focused, so an out-of-range entry never stays on screen
        goalInput.value = formatLiters(state.goalMl);
        render();
    });

    // Saved in another tab: without its changes, the next save here would undo them
    window.addEventListener('storage', e => {
        if (e.key !== WATER_STORAGE_KEY) return;
        Object.assign(state, loadState());
        render();
    });

    render();
    return render;
}
