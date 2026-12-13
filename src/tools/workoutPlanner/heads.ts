/**
 * How well each exercise trains each head of a muscle. A rating string has one letter per part, in order; "-" means
 * it does not train that part to speak of. Few exercises have been measured head by head, so most of this is anatomy.
 */

import { EXERCISES, TIERS, canDo, type Equipment, type Exercise, type Muscle } from './data';

export interface Part {
    name: string;
    /** The muscle list this part belongs to; switching that muscle off drops the part. */
    muscle: Muscle;
}

export interface Group {
    name: string;
    note: string;
    parts: Part[];
    ratings: Record<string, string>;
}

const parts = (muscle: Muscle, ...names: string[]): Part[] => names.map(name => ({ name, muscle }));

export const GROUPS: Group[] = [
    {
        name: 'Core',
        note: 'Abs curl the trunk, obliques rotate and side-bend it, and the deep core (inner abs) draws the belly in and braces.',
        parts: [...parts('abs', 'Abs'), ...parts('obliques', 'Obliques'), ...parts('deepcore', 'Inner abs')],
        ratings: {
            'Cable crunch': 'SC-',
            'Hanging leg raise': 'A-C',
            'Weighted decline or floor crunch': 'A--',
            'Ab wheel or barbell rollout': 'ACB',
            'Hollow body hold': 'BCB',
            'Frog sit-up': 'B--',
            'Reverse crunch': 'B-C',
            Plank: 'CCB',
            'Cable woodchop': 'CSC',
            'Hanging oblique knee raise': 'BA-',
            'Decline oblique crunch': 'BA-',
            'Dumbbell side bend': '-B-',
            'Pallof press': '-BB',
            'Side plank': '-BB',
            'Stomach vacuum': '--A',
            'Dead bug': 'C-B'
        }
    },
    {
        name: 'Quads',
        note: 'Four heads. The three vasti only straighten the knee and love deep squats. The rectus femoris also crosses the hip, so squats barely grow it: it needs knee bending with a straight hip.',
        parts: parts('quads', 'Rectus femoris', 'Three vasti'),
        ratings: {
            'Hack squat or pendulum squat': 'CS',
            'Back squat': 'CS',
            'Bulgarian split squat': 'CS',
            'Sissy squat': 'SB',
            'Leg extension, leaning back': 'SA',
            'Barbell split squat': 'CA',
            'Heel-elevated goblet squat': 'CB',
            'Reverse Nordic curl': 'SB',
            'Shrimp squat or pistol squat': 'CB'
        }
    },
    {
        name: 'Chest',
        note: 'One muscle with an upper (clavicular) and a middle/lower (sternal) part. Inclines favour the upper part, flat presses and flies the rest.',
        parts: parts('chest', 'Upper chest', 'Middle and lower'),
        ratings: {
            'Incline dumbbell press, 30°': 'SA',
            'Barbell bench press': 'BS',
            'Machine chest press': 'BA',
            'Deficit push-up with backpack': 'BA',
            'Cable fly or pec deck': 'BA',
            'Dumbbell squeeze press on the floor': 'CB',
            'Barbell floor press': 'CB',
            'Push-up': 'CB',
            'Neck press (guillotine)': 'AA'
        }
    },
    {
        name: 'Back',
        note: 'Lats pull the arm down towards the hip; the upper back draws the shoulder blades together. A row with elbows about 45° out is the closest to doing both.',
        parts: [...parts('lats', 'Lats'), ...parts('upperback', 'Upper back')],
        ratings: {
            'Pull-up or chin-up': 'SB',
            'Gironda sternum chin-up': 'AA',
            'Lat pulldown': 'SB',
            'One-arm cable pulldown': 'S-',
            'One-arm dumbbell row to the hip': 'AB',
            'Barbell row, close underhand grip': 'AA',
            'Cable or band straight-arm pulldown': 'B-',
            'Dumbbell pullover': 'B-',
            'Sliding towel pulldown': 'BC',
            'Bedsheet door row': 'BB',
            'Band pulldown': 'C-',
            'Doorframe row, one arm': 'CC',
            'Towel door row': 'CC',
            'Chest-supported dumbbell row': 'AS',
            'Seated cable or machine row': 'AS',
            'Meadows row': 'BA',
            'Barbell row, wide grip': 'BS',
            'Bent-over two-dumbbell row, elbows out': 'BA',
            'Inverted row': 'BB',
            'Inverted row under a sturdy table': 'BB',
            'Prone Y and T raise': '-C'
        }
    },
    {
        name: 'Hamstrings',
        note: 'Three heads cross hip and knee and need both a hinge and a curl. The short head of the biceps femoris only crosses the knee, so hinges miss it completely.',
        parts: parts('hamstrings', 'Long heads', 'Short head'),
        ratings: {
            'Seated leg curl': 'SA',
            'Barbell Romanian deadlift': 'S-',
            'Dumbbell Romanian deadlift, B-stance': 'A-',
            'Lying leg curl': 'AA',
            'Nordic curl': 'AS',
            'Dumbbell leg curl, lying': 'BB',
            'Band leg curl': 'BB',
            'Sliding towel leg curl': 'BB'
        }
    },
    {
        name: 'Delts',
        note: 'Three heads that pull in different directions: front raises the arm forward, side lifts it out, rear pulls it back. That is why no exercise can train all three hard.',
        parts: [...parts('frontdelts', 'Front'), ...parts('sidedelts', 'Side'), ...parts('reardelts', 'Rear')],
        ratings: {
            'Seated dumbbell shoulder press': 'SB-',
            'Standing overhead press': 'SC-',
            'Pike or handstand push-up': 'AC-',
            'Cable lateral raise': '-S-',
            'Dumbbell lateral raise': '-S-',
            'Lu raise': 'BA-',
            'Side-lying or incline lateral raise': '-A-',
            'Lean-away lateral raise': '-A-',
            'Machine lateral raise': '-A-',
            'Band lateral raise': '-B-',
            'Backpack or bottle lateral raise': '-C-',
            'Cable Y-raise': '-AB',
            'Reverse pec deck': '--S',
            'Cross-body cable reverse fly': '--S',
            'Powell raise': '--A',
            'Incline reverse dumbbell fly': '--A',
            'Bent-over reverse fly': '--B',
            'Band pull-apart': '--B',
            'Wide barbell row to the neck': '--B'
        }
    },
    {
        name: 'Triceps',
        note: 'Three heads. The lateral and medial heads only straighten the elbow. The long head also crosses the shoulder, so it is stretched only with your arm overhead, and presses grow it poorly.',
        parts: parts('triceps', 'Long head', 'Lateral head', 'Medial head'),
        ratings: {
            'Overhead cable extension': 'SSS',
            'Overhead dumbbell extension': 'SAA',
            'Incline skull crusher, behind the head': 'AAA',
            'Barbell skull crusher': 'AAA',
            'JM press': 'BSS',
            'Cable pushdown': 'BAA',
            'Close-grip bench press': 'CSS',
            'Bodyweight skull crusher': 'ABB',
            'Diamond push-up': 'CBB'
        }
    },
    {
        name: 'Biceps',
        note: 'Long head (outer, favoured with the arm behind you), short head (inner, favoured with the arm in front) and the brachialis underneath, which only bends the elbow.',
        parts: parts('biceps', 'Long head', 'Short head', 'Brachialis'),
        ratings: {
            'Preacher curl': 'BSS',
            'Incline dumbbell curl': 'SAB',
            'Bayesian cable curl': 'SAB',
            'Spider or chest-supported curl': 'BSA',
            'One-arm dumbbell preacher curl over a bench or chair': 'BSA',
            'Barbell curl': 'AAA',
            'Drag curl': 'ABB',
            'Chin-up': 'BAA',
            'Band curl': 'BBB',
            'Backpack curl': 'CCC'
        }
    },
    {
        name: 'Forearms',
        note: 'Flexors on the palm side, extensors on top, and the brachioradialis, which bends the elbow.',
        parts: parts('forearms', 'Flexors', 'Extensors', 'Brachioradialis'),
        ratings: {
            'Dumbbell wrist curl and reverse wrist curl': 'SS-',
            'Zottman curl': 'BAA',
            'Reverse barbell curl': '-AS',
            'Dead hang': 'B--'
        }
    },
    {
        name: 'Calves',
        note: 'The gastrocnemius crosses the knee and needs a straight leg. The soleus underneath works with the leg straight or bent.',
        parts: parts('calves', 'Gastrocnemius', 'Soleus'),
        ratings: {
            'Standing calf raise': 'SA',
            'Single-leg calf raise on a step, holding weight': 'SA',
            'Barbell calf raise on a plate': 'AA',
            'Seated calf raise': 'CA'
        }
    }
];

type Tier = Exercise['tier'];

export interface Rated {
    muscle: Muscle;
    exercise: Exercise;
    tier: Tier;
}

const POINTS: Record<string, number> = { S: 4, A: 3, B: 2, C: 1 };
export const points = (letter: string): number => POINTS[letter] ?? 0;

/** What each lift asks of the lower back, which no tier list group holds. */
export const LOWER_BACK: Record<string, string> = {
    'Back extension, 45°': 'S',
    'Barbell deadlift': 'S',
    'Good morning': 'A',
    'Barbell Romanian deadlift': 'A',
    Superman: 'B',
    'Dumbbell Romanian deadlift, B-stance': 'B',
    'Barbell row, close underhand grip': 'B',
    'Barbell row, wide grip': 'B',
    'Bird dog': 'C',
    'Meadows row': 'C',
    'One-arm dumbbell row to the hip': 'C',
    'Bent-over two-dumbbell row, elbows out': 'C',
    'Inverted row': 'C',
    'Inverted row under a sturdy table': 'C',
    'Prone Y and T raise': 'C'
};

/** Lats and upper back for the lifts listed under the lower back, which the back group leaves out. */
export const HINGE_BACK: Record<string, string> = { 'Barbell deadlift': 'CB', Superman: '-C' };

/** How an exercise rates on each head of one muscle; nothing for a muscle with a single part. */
export function headRatings(muscle: Muscle, exercise: Exercise): { name: string; letter: string; score: number }[] {
    const group = GROUPS.find(g => g.parts.some(p => p.muscle === muscle));
    const rating = group?.ratings[exercise.name] ?? '';
    const found = (group?.parts ?? []).flatMap((part, i) => {
        const letter = part.muscle === muscle ? (rating[i] ?? '-') : null;
        return letter === null ? [] : [{ name: part.name, letter, score: points(letter) }];
    });
    return found.length > 1 ? found : [];
}

/** One grade for the whole muscle, held back by its weakest head; null when a head gets nothing. */
export function overall(letters: number[]): Tier | null {
    const worst = Math.min(...letters);
    const average = letters.reduce((a, b) => a + b, 0) / letters.length;
    if (worst === 0) return null;
    if (worst >= 3 && average >= 3.5) return 'S';
    if (worst >= 3) return 'A';
    return worst === 2 ? 'B' : 'C';
}

/**
 * The tier list for one tab: a single part, or all of `wanted` together when `part` is undefined. What you can do
 * comes first.
 */
export function rate(group: Group, wanted: Part[], equipment: Equipment[], part?: Part): Rated[] {
    const muscles = [...new Set(group.parts.map(p => p.muscle))];
    const order = (r: Rated): number => (canDo(r.exercise, equipment) ? 0 : TIERS.length) + TIERS.indexOf(r.tier);
    return muscles
        .flatMap(muscle => EXERCISES[muscle].map(exercise => ({ muscle, exercise })))
        .flatMap(({ muscle, exercise }): Rated[] => {
            const rating = group.ratings[exercise.name] ?? '';
            const letter = (p: Part): string => rating[group.parts.indexOf(p)] ?? '-';
            const single = part && letter(part) !== '-' ? (letter(part) as Tier) : null;
            const tier = part ? single : overall(wanted.map(p => points(letter(p))));
            // An S+ lift keeps its mark wherever it rates S
            return tier ? [{ muscle, exercise, tier: tier === 'S' && exercise.tier === 'S+' ? 'S+' : tier }] : [];
        })
        .sort((a, b) => order(a) - order(b));
}

/** Whether one exercise is enough, and if not, the best one for each part. */
export function verdict(group: Group, wanted: Part[], equipment: Equipment[], part?: Part): string {
    if (part) {
        const top = rate(group, wanted, equipment, part).find(r => canDo(r.exercise, equipment));
        return top
            ? `Best for ${part.name.toLowerCase()}: ${top.exercise.name}.`
            : 'Nothing for this with your equipment.';
    }
    const names = wanted.map(w => w.name.toLowerCase()).join(', ');
    const best = rate(group, wanted, equipment).find(r => canDo(r.exercise, equipment));
    if (best && best.tier !== 'B' && best.tier !== 'C') {
        return `One is enough: ${best.exercise.name} trains ${names} well. A second exercise is for variety, not need.`;
    }
    const picks = wanted.flatMap(part => {
        const top = rate(group, wanted, equipment, part).find(r => canDo(r.exercise, equipment));
        return top ? [top.exercise.name] : [];
    });
    if (!picks.length) return 'Nothing for this with your equipment.';
    const unique = [...new Set(picks)];
    if (unique.length === 1) return `Your best option is ${unique.join()}, though it does not train every part fully.`;
    return `No single exercise trains all of ${names} well. Do: ${unique.join(' + ')}.`;
}
