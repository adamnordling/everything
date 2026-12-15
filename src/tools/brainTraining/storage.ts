import { localDateKey } from '../../core/dates';
import { readJson, writeJson } from '../../core/storage';
import type { BrainTrainingState, ModuleId } from './types';

export const BRAIN_TRAINING_STORAGE_KEY = 'everything:brain-training:v1';

export const MODULE_ORDER: ModuleId[] = [
    'zetamac',
    'flash-focus',
    'dual-n-back',
    'spatial-grid',
    'stroop',
    'reaction',
    'wordle',
    'logic',
    'aim-precision',
    'type-racer'
];

function getYesterdayDateKey(): string {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return localDateKey(d);
}

const freshDay = (date = localDateKey()): BrainTrainingState['today'] => ({
    date,
    completed: {},
    externalDone: [],
    circuitElapsedMs: 0,
    circuitFinishedAt: null
});

/** Starts a new day's circuit when the page was left open past midnight. False when it is still the same day. */
export function rollOverDay(state: BrainTrainingState): boolean {
    const todayKey = localDateKey();
    if (state.today.date === todayKey) return false;
    state.today = freshDay(todayKey);
    if (state.lastCompletedDate && state.lastCompletedDate !== getYesterdayDateKey()) state.streakDays = 0;
    if (state.wordleDaily?.date !== todayKey) state.wordleDaily = null;
    return true;
}

export function createDefaultState(): BrainTrainingState {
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
            typeRacerBestByMode: {},
            logicBest: {},
            logicLevel: 2,
            logicStats: {}
        },
        today: freshDay(),
        wordleDaily: null
    };
}

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Saved records can come from an imported file and end up in HTML, so only numbers under plain keys are kept. */
function keep<T>(value: unknown, valid: (v: unknown) => v is T): Record<string, T> {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
    return Object.fromEntries(
        Object.entries(value).filter((e): e is [string, T] => /^[\w-]+$/.test(e[0]) && valid(e[1]))
    );
}

const isTally = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2 && v.every(isNumber);

export function loadBrainTrainingState(): BrainTrainingState {
    const todayKey = localDateKey();
    const yesterdayKey = getYesterdayDateKey();
    const fallback = createDefaultState();

    const parsed = readJson(BRAIN_TRAINING_STORAGE_KEY);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return fallback;
    }
    const rec = parsed as Partial<BrainTrainingState>;
    const rawPbs: unknown = rec.pbs;
    const pbsObj =
        typeof rawPbs === 'object' && rawPbs !== null && !Array.isArray(rawPbs)
            ? (rawPbs as Partial<BrainTrainingState['pbs']>)
            : {};
    const scalars = Object.fromEntries(Object.entries(pbsObj).filter(([, v]) => v === null || isNumber(v)));
    const pbs: BrainTrainingState['pbs'] = {
        ...fallback.pbs,
        ...(scalars as Partial<BrainTrainingState['pbs']>),
        zetamacByPreset: keep(pbsObj.zetamacByPreset, isNumber),
        typeRacerBestByMode: keep(pbsObj.typeRacerBestByMode, isNumber),
        logicBest: keep(pbsObj.logicBest, isNumber),
        logicStats: keep(pbsObj.logicStats, isTally)
    };

    let streakDays = typeof rec.streakDays === 'number' ? rec.streakDays : 0;
    const lastCompletedDate = typeof rec.lastCompletedDate === 'string' ? rec.lastCompletedDate : null;
    if (lastCompletedDate && lastCompletedDate !== todayKey && lastCompletedDate !== yesterdayKey) {
        streakDays = 0;
    }

    const isSameDay = rec.today?.date === todayKey;
    const todayState: BrainTrainingState['today'] =
        isSameDay && rec.today
            ? {
                  date: todayKey,
                  completed: { ...rec.today.completed },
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
}

export function saveBrainTrainingState(state: BrainTrainingState): void {
    writeJson(BRAIN_TRAINING_STORAGE_KEY, state);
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
