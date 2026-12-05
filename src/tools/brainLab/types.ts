export type ModuleId =
    | 'zetamac'
    | 'flash-focus'
    | 'dual-n-back'
    | 'spatial-grid'
    | 'stroop'
    | 'reaction'
    | 'wordle'
    | 'aim-precision'
    | 'type-racer';

export interface ModuleCompletion {
    score: number;
    summary: string;
    completedAt: number;
}

export interface WordleDailyProgress {
    date: string;
    target: string;
    guesses: string[];
    status: 'playing' | 'won' | 'lost';
}

export interface BrainLabPbs {
    zetamacByPreset: Record<string, number>;
    flashFocusBestMs: number | null;
    dualNBackMaxN: number;
    dualNBackBestAcc: number;
    spatialGridMax: number;
    stroopBest: number;
    reactionBestMedianMs: number | null;
    wordleWins: number;
    wordleStreak: number;
    aimBestScore: number;
    aimBestAvgMs: number | null;
    typeRacerBestWpm: number;
    typeRacerBestByMode: Record<string, number>;
}

export interface BrainLabTodayState {
    date: string;
    completed: Partial<Record<ModuleId, ModuleCompletion>>;
    externalDone: string[];
    circuitElapsedMs: number;
    circuitFinishedAt: number | null;
}

export interface BrainLabState {
    streakDays: number;
    lastCompletedDate: string | null;
    fastestCircuitMs: number | null;
    autoAdvance: boolean;
    pbs: BrainLabPbs;
    today: BrainLabTodayState;
    wordleDaily: WordleDailyProgress | null;
}

export interface ModuleCallbacks {
    getState: () => BrainLabState;
    persist: () => void;
    onModuleStart: (id: ModuleId) => void;
    onModuleComplete: (id: ModuleId, score: number, summary: string, isNewPb: boolean) => void;
}

export interface ModuleMeta {
    id: ModuleId;
    order: string;
    title: string;
    shortTitle: string;
    scienceTag: string;
    subtitle: string;
}
