import type { BrainLabState, ModuleId } from './types';

export const BRAINLAB_STORAGE_KEY = 'everything_brainlab_v1';

export const MODULE_ORDER: ModuleId[] = [
    'zetamac',
    'flash-focus',
    'dual-n-back',
    'spatial-grid',
    'stroop',
    'reaction',
    'wordle',
    'aim-precision',
    'type-racer'
];

export function getTodayDateKey(date = new Date()): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function getYesterdayDateKey(): string {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return getTodayDateKey(d);
}

export function createDefaultState(): BrainLabState {
    const today = getTodayDateKey();
    return {
        streakDays: 0,
        lastCompletedDate: null,
        fastestCircuitMs: null,
        autoAdvance: false,
        pbs: {
            zetamacByPreset: {},
            flashFocusBestMs: null,
            dualNBackMaxN: 2,
            dualNBackBestAcc: 0,
            spatialGridMax: 0,
            stroopBest: 0,
            reactionBestMedianMs: null,
            wordleWins: 0,
            wordleStreak: 0,
            aimBestScore: 0,
            aimBestAvgMs: null,
            typeRacerBestWpm: 0,
            typeRacerBestByMode: {}
        },
        today: {
            date: today,
            completed: {},
            externalDone: [],
            circuitElapsedMs: 0,
            circuitFinishedAt: null
        },
        wordleDaily: null
    };
}

export function loadBrainLabState(): BrainLabState {
    const todayKey = getTodayDateKey();
    const yesterdayKey = getYesterdayDateKey();
    const fallback = createDefaultState();

    try {
        const raw = localStorage.getItem(BRAINLAB_STORAGE_KEY);
        if (!raw) return fallback;
        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            return fallback;
        }
        const rec = parsed as Partial<BrainLabState>;
        const rawPbs: unknown = rec.pbs;
        const pbsObj =
            typeof rawPbs === 'object' && rawPbs !== null && !Array.isArray(rawPbs)
                ? (rawPbs as Partial<BrainLabState['pbs']>)
                : {};
        const rawZeta: unknown = pbsObj.zetamacByPreset;
        const rawTypeModes: unknown = pbsObj.typeRacerBestByMode;
        const pbs: BrainLabState['pbs'] = {
            ...fallback.pbs,
            ...pbsObj,
            zetamacByPreset:
                typeof rawZeta === 'object' && rawZeta !== null && !Array.isArray(rawZeta)
                    ? (rawZeta as Record<string, number>)
                    : {},
            typeRacerBestByMode:
                typeof rawTypeModes === 'object' && rawTypeModes !== null && !Array.isArray(rawTypeModes)
                    ? (rawTypeModes as Record<string, number>)
                    : {}
        };

        let streakDays = typeof rec.streakDays === 'number' ? rec.streakDays : 0;
        const lastCompletedDate = typeof rec.lastCompletedDate === 'string' ? rec.lastCompletedDate : null;
        if (lastCompletedDate && lastCompletedDate !== todayKey && lastCompletedDate !== yesterdayKey) {
            streakDays = 0;
        }

        const isSameDay = rec.today?.date === todayKey;
        const todayState: BrainLabState['today'] =
            isSameDay && rec.today
                ? {
                      date: todayKey,
                      completed: rec.today.completed,
                      externalDone: Array.isArray(rec.today.externalDone) ? rec.today.externalDone : [],
                      circuitElapsedMs: typeof rec.today.circuitElapsedMs === 'number' ? rec.today.circuitElapsedMs : 0,
                      circuitFinishedAt:
                          typeof rec.today.circuitFinishedAt === 'number' ? rec.today.circuitFinishedAt : null
                  }
                : fallback.today;

        const wordleDaily = rec.wordleDaily && rec.wordleDaily.date === todayKey ? rec.wordleDaily : null;

        return {
            streakDays,
            lastCompletedDate,
            fastestCircuitMs: typeof rec.fastestCircuitMs === 'number' ? rec.fastestCircuitMs : null,
            autoAdvance: typeof rec.autoAdvance === 'boolean' ? rec.autoAdvance : false,
            pbs,
            today: todayState,
            wordleDaily
        };
    } catch {
        return fallback;
    }
}

export function saveBrainLabState(state: BrainLabState): void {
    try {
        localStorage.setItem(BRAINLAB_STORAGE_KEY, JSON.stringify(state));
    } catch {
        // Ignore quota limits
    }
}

export function formatDurationMs(ms: number): string {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) {
        return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
