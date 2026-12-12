export type ModuleId =
    | 'zetamac'
    | 'flash-focus'
    | 'dual-n-back'
    | 'spatial-grid'
    | 'stroop'
    | 'reaction'
    | 'wordle'
    | 'logic'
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

export interface BrainTrainingPbs {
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
    logicBest: Record<string, number>;
    /** Difficulty the next logic run starts at. */
    logicLevel: number;
    /** [correct, answered] per question type. */
    logicStats: Record<string, [number, number]>;
}

export interface BrainTrainingTodayState {
    date: string;
    completed: Partial<Record<ModuleId, ModuleCompletion>>;
    externalDone: string[];
    circuitElapsedMs: number;
    circuitFinishedAt: number | null;
}

export interface BrainTrainingState {
    streakDays: number;
    lastCompletedDate: string | null;
    fastestCircuitMs: number | null;
    autoAdvance: boolean;
    pbs: BrainTrainingPbs;
    today: BrainTrainingTodayState;
    wordleDaily: WordleDailyProgress | null;
}

export interface ModuleCallbacks {
    getState: () => BrainTrainingState;
    persist: () => void;
    onModuleStart: (id: ModuleId) => void;
    onModuleComplete: (id: ModuleId, score: number, summary: string, isNewPb: boolean) => void;
}
