import { EXERCISES, MUSCLES, TIERS, canDo, type Equipment, type Exercise, type Muscle } from './data';
import { headRatings } from './heads';

export { canDo };

export const GOALS = { muscle: 'Build muscle', strength: 'Get stronger' } as const;
export const LEVELS = { beginner: 'Under 1 year', intermediate: '1–3 years', advanced: 'Over 3 years' } as const;
export const DAYS = [2, 3, 4, 5, 6] as const;
export const STYLES = {
    auto: 'Choose for me',
    full: 'Full body',
    upperlower: 'Upper / lower',
    ppl: 'Push / pull / legs'
} as const;

export const VOLUMES = { standard: 'Standard: 2–4 sets', low: 'Time saver: 1–2 sets to failure' } as const;

/** More training history means more weekly sets, which fit better over more days. */
const RECOMMENDED_DAYS: Record<keyof typeof LEVELS, (typeof DAYS)[number]> = {
    beginner: 3,
    intermediate: 4,
    advanced: 5
};
const LONG_MINUTES = 90;

/** The profile with every "choose for me" answered. */
type Settled = Profile & { days: (typeof DAYS)[number]; volume: keyof typeof VOLUMES };

export const ORDERS = { az: 'A–Z', training: 'Best training order' } as const;

export interface Profile {
    equipment: Equipment[];
    goal: keyof typeof GOALS;
    level: keyof typeof LEVELS;
    days: (typeof DAYS)[number] | 'auto';
    style: keyof typeof STYLES;
    volume: keyof typeof VOLUMES | 'auto';
    order: keyof typeof ORDERS;
    /** Muscles with no direct exercises; they still get what compound lifts give them. */
    skip: Muscle[];
}

export interface Line {
    muscle: Muscle;
    exercise: Exercise;
    sets: number;
    reps: string;
    rest: string;
    /** The next best choice, for variety or a busy station. */
    swap: Exercise | undefined;
    /** For an exercise added on request: the name it was asked for by, which also removes it. */
    extra: string | undefined;
}

export interface Day {
    name: string;
    /** How many days a week this session is done. */
    times: number;
    lines: Line[];
    /** Muscles that need nothing extra because the other lifts train them. */
    covered: Muscle[];
    minutes: number;
}

export interface Plan {
    title: string;
    /** What was chosen for you, and why. */
    chosen: string[];
    /** Sets are taken to failure. */
    low: boolean;
    days: Day[];
    /** Each training day of the week and which of `days` it does. */
    week: { weekday: string; session: string }[];
    /** Weekly sets per muscle: direct ones count one, indirect ones half. */
    volume: { muscle: Muscle; sets: number; target: number }[];
}

const ALL = Object.keys(MUSCLES) as Muscle[];
const PUSH: Muscle[] = ['chest', 'sidedelts', 'frontdelts', 'triceps'];
const PULL: Muscle[] = ['lats', 'upperback', 'reardelts', 'biceps', 'traps', 'forearms', 'lowerback', 'abs', 'obliques', 'deepcore'];
const LEGS: Muscle[] = ['quads', 'hamstrings', 'glutes', 'calves'];
const CORE: Muscle[] = ['abs', 'obliques', 'deepcore'];
const UPPER = ALL.filter(m => !LEGS.includes(m) && !CORE.includes(m) && m !== 'lowerback');
// The lower back comes after the hinges, which often train it enough already
const LOWER: Muscle[] = [...LEGS, ...CORE, 'lowerback'];

type Template = [string, Muscle[]];

const CYCLES: Record<Exclude<Profile['style'], 'auto'>, Template[]> = {
    full: [['Full body', ALL]],
    upperlower: [
        ['Upper', UPPER],
        ['Lower', LOWER]
    ],
    ppl: [
        ['Push', PUSH],
        ['Pull', PULL],
        ['Legs', LEGS]
    ]
};

function week(profile: Settled): Template[] {
    const { days, style } = profile;
    let cycle: Template[];
    if (style !== 'auto') cycle = CYCLES[style];
    else if (days <= 3) cycle = CYCLES.full;
    else if (days === 4) cycle = CYCLES.upperlower;
    else if (days === 5) cycle = [...CYCLES.upperlower, ...CYCLES.ppl];
    else cycle = CYCLES.ppl;
    return Array.from({ length: days }, (_, i) => cycle[i % cycle.length] as Template);
}

/** Weekly sets for a muscle, by experience. */
const WEEKLY: Record<Profile['level'], number> = { beginner: 8, intermediate: 12, advanced: 16 };
/** Smaller muscles, or ones compounds cover well, get a share of that. */
const SHARE: Partial<Record<Muscle, number>> = {
    glutes: 0.75,
    lowerback: 0.5,
    reardelts: 0.75,
    frontdelts: 0.5,
    traps: 0.5,
    forearms: 0.5,
    abs: 0.75,
    calves: 0.75,
    obliques: 0.5,
    deepcore: 0.5
};

/** Trained well enough by other lifts that they may get no exercise of their own. */
const FILLABLE: Muscle[] = ['frontdelts', 'glutes', 'lowerback', 'traps', 'forearms'];
/** Which days to train, spread for rest. */
const WEEKDAYS: Record<Settled['days'], string[]> = {
    2: ['Monday', 'Thursday'],
    3: ['Monday', 'Wednesday', 'Friday'],
    4: ['Monday', 'Tuesday', 'Thursday', 'Friday'],
    5: ['Monday', 'Tuesday', 'Wednesday', 'Friday', 'Saturday'],
    6: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
};

/** Every exercise for a muscle, those you can do first, each part best tier first. */
export function ranked(muscle: Muscle, equipment: Equipment[]): Exercise[] {
    const order = (e: Exercise): number => (canDo(e, equipment) ? 0 : TIERS.length) + TIERS.indexOf(e.tier);
    return [...EXERCISES[muscle]].sort((a, b) => order(a) - order(b));
}

/**
 * The choice for a muscle trained by one exercise alone: among those within a tier of the best, and as much a
 * compound lift as it is, the one whose weakest head fares best.
 */
function mostEven(muscle: Muscle, options: Exercise[]): Exercise | undefined {
    const [top] = options;
    if (!top) return undefined;
    const score = (e: Exercise): number => {
        const heads = headRatings(muscle, e).map(head => head.score);
        return heads.length ? Math.min(...heads) * 10 + heads.reduce((a, b) => a + b, 0) / heads.length : 0;
    };
    const limit = TIERS.indexOf(top.tier) + 1;
    return options
        .filter(e => TIERS.indexOf(e.tier) <= limit && e.compound === top.compound)
        .reduce((best, e) => (score(e) > score(best) ? e : best), top);
}

/** Exercises that train some head better than those already done, each with the heads it improves. */
export function additions(muscle: Muscle, done: Exercise[], pool: Exercise[]): { exercise: Exercise; heads: string[] }[] {
    const score = (e: Exercise, i: number): number => headRatings(muscle, e)[i]?.score ?? 0;
    const found = new Map<Exercise, string[]>();
    const [first] = done;
    (first ? headRatings(muscle, first) : []).forEach((head, i) => {
        let top = Math.max(...done.map(e => score(e, i)));
        let best: Exercise | undefined;
        for (const e of pool) {
            if (score(e, i) <= top) continue;
            top = score(e, i);
            best = e;
        }
        if (best) found.set(best, [...(found.get(best) ?? []), head.name.toLowerCase()]);
    });
    return [...found].map(([exercise, heads]) => ({ exercise, heads }));
}

/** Held for time, not repeated. */
const HOLDS = ['Stomach vacuum', 'Plank', 'Side plank', 'Hollow body hold', 'Dead hang'];

/** How an exercise is loaded and rested, which differs between a lift and the one that replaces it. */
export function prescription(exercise: Exercise, goal: Profile['goal']): Pick<Line, 'reps' | 'rest'> {
    const bodyweight = exercise.needs.length === 0;
    const heavy = goal === 'strength' && exercise.compound && !bodyweight;
    let reps = exercise.compound ? '6–10' : '10–15';
    if (bodyweight) reps = '8–30';
    if (heavy) reps = '3–6';
    if (HOLDS.includes(exercise.name)) reps = '10–30 s holds';
    return { reps, rest: heavy ? '3–5 min' : exercise.compound ? '2–3 min' : '1–2 min' };
}

/** `extras` names the "session/muscle" pairs that get an exercise although other lifts cover them. */
export function buildPlan(profile: Profile, extras: ReadonlySet<string> = new Set()): Plan {
    const days = profile.days === 'auto' ? RECOMMENDED_DAYS[profile.level] : profile.days;
    const chosen: string[] = [];
    if (profile.days === 'auto') {
        chosen.push(`${String(days)} days, a good fit with ${LEVELS[profile.level].toLowerCase()} of training.`);
    }
    let plan = schedule({ ...profile, days, volume: profile.volume === 'auto' ? 'standard' : profile.volume }, extras);
    if (profile.volume === 'auto') {
        const long = plan.days.some(d => d.minutes > LONG_MINUTES);
        if (long) plan = schedule({ ...profile, days, volume: 'low' }, extras);
        chosen.push(
            long
                ? `1–2 sets to failure, because full sets would run past ${String(LONG_MINUTES)} minutes.`
                : 'Standard sets: they build the most and fit in your sessions.'
        );
    }
    return { ...plan, chosen };
}

function schedule(profile: Settled, extras: ReadonlySet<string>): Plan {
    const split = week(profile);
    // A session that repeats is planned once, so identical days are not listed twice
    const sessions = [...new Map(split).entries()].map(([name, muscles]) => ({
        name,
        muscles,
        times: split.filter(([n]) => n === name).length
    }));
    const low = profile.volume === 'low';
    const credit = new Map<Muscle, number>();
    const targetOf = (m: Muscle): number => Math.round(WEEKLY[profile.level] * (SHARE[m] ?? 1));
    const add = (m: Muscle, sets: number): void => {
        credit.set(m, (credit.get(m) ?? 0) + sets);
    };
    const turns = new Map<Muscle, number>();

    const days = sessions.map(({ name, muscles, times }, index): Day => {
        const lines: Line[] = [];
        const covered: Muscle[] = [];
        for (const muscle of muscles) {
            if (profile.skip.includes(muscle)) continue;
            const left = sessions
                .slice(index)
                .filter(s => s.muscles.includes(muscle))
                .reduce((sum, s) => sum + s.times, 0);
            const need = (targetOf(muscle) - (credit.get(muscle) ?? 0)) / left;
            // Compound lifts already chosen have covered it
            const spare = need < 0.75 && FILLABLE.includes(muscle);
            if (spare && !extras.has(`${name}/${muscle}`)) {
                covered.push(muscle);
                continue;
            }
            const options = ranked(muscle, profile.equipment).filter(e => canDo(e, profile.equipment));
            const turn = turns.get(muscle) ?? 0;
            // The two best take turns between different sessions, unless the second is clearly worse
            const good = options[1] !== undefined && options[1].tier !== 'B' && options[1].tier !== 'C';
            const pick = turn % 2 && good ? 1 : 0;
            const alone = sessions.filter(s => s.muscles.includes(muscle)).length === 1;
            const exercise = alone ? mostEven(muscle, options) : options[pick];
            if (!exercise) continue;
            turns.set(muscle, turn + 1);
            const sets = low
                ? Math.min(2, Math.max(1, Math.round(need * 0.6)))
                : Math.min(4, Math.max(2, Math.round(need)));
            const put = (e: Exercise, count: number, swap: Exercise | undefined, extra: string | undefined): void => {
                add(muscle, count * times);
                e.also.forEach(m => {
                    add(m, (count * times) / 2);
                });
                lines.push({ muscle, exercise: e, sets: count, ...prescription(e, profile.goal), swap, extra });
            };
            const key = `${name}/${muscle}`;
            const others = options.filter(e => e !== exercise);
            // The one shown beside it is an alternative, so preferably not one offered as an addition too
            const suggested = additions(muscle, [exercise], others).map(a => a.exercise);
            put(exercise, sets, others.find(e => !suggested.includes(e)) ?? others[0], spare ? key : undefined);
            for (const added of options) {
                if (added !== exercise && extras.has(`${key}+${added.name}`)) {
                    put(added, low ? 1 : 2, undefined, `${key}+${added.name}`);
                }
            }
        }
        // About 2.5 minutes per set with its rest, plus warm-up
        const total = lines.reduce((sum, l) => sum + l.sets, 0);
        return { name, times, lines, covered, minutes: Math.round((total * 2.5 + 10) / 5) * 5 };
    });

    return {
        chosen: [],
        low,
        title: `${String(profile.days)} days a week`,
        days,
        week: split.map(([session], i) => ({ weekday: WEEKDAYS[profile.days][i] as string, session })),
        volume: ALL.map(muscle => ({
            muscle,
            sets: credit.get(muscle) ?? 0,
            target: profile.skip.includes(muscle) ? 0 : targetOf(muscle)
        }))
    };
}
