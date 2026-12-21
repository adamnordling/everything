/**
 * The stretching side of the planner: the reader picks what to improve and gets one routine for it, with what it can
 * honestly promise. Below that, the stretches ranked per muscle. Rankings are judged from anatomy and how direct the evidence is, not
 * measured head to head.
 *
 * Sources: the 2025 Delphi consensus and Ingram's 2025 dose meta-analysis (stretching), Warneke 2024 (posture:
 * strengthening changes neck and upper back, stretching does not), Lauersen 2014 and van Dyk 2019 (injuries), the
 * 2011 Cochrane review (soreness).
 */

import { icon, menu, moreButton } from './menu';
import { escapeHtml as esc } from '../../core/dom';
import { EQUIPMENT, MUSCLES, type Equipment, type Muscle } from './data';
import { overall, points } from './heads';
import { TIPS, meter, photos, tierMark, videoOf } from './media';
import { STRETCH_TIPS } from './stretchTips';

interface Move {
    name: string;
    how: string;
}

const st = (name: string, how: string): Move => ({ name, how });

/** Every stretch, drill and exercise on this side, with how to do it. */
const MOVES: Move[] = [
    st(
        'Kneeling hip flexor stretch',
        'One knee down, tuck your pelvis under, then shift forward without arching your back.'
    ),
    st('Couch stretch', 'Back knee by a wall or sofa, shin up it, squeeze the glute and come upright.'),
    st('Quad stretch on all fours', 'From a half kneel, pull the back heel towards your seat.'),
    st('Side-lying quad stretch', 'Lie on your side and pull the top heel back, knees together.'),
    st('Standing hamstring and calf stretch', 'Heel forward, toes up, hinge at the hips with a flat back.'),
    st('Lying hamstring stretch', 'On your back, raise one straight leg and hold it with hands or a strap.'),
    st('Seated hamstring stretch', 'Legs out, reach forward from the hips, not by rounding the back.'),
    st('Straddle stretch', 'Legs wide, knees up to the ceiling, walk your hands forward.'),
    st('Frog stretch', 'On hands and knees, slide the knees wide, shins parallel, and sit back gently.'),
    st('Butterfly stretch', 'Soles together, sit tall, let the knees sink. Do not bounce.'),
    st('Wall calf stretch', 'Hands on the wall, back leg straight, heel down.'),
    st('Soleus stretch', 'As the calf stretch, but bend the back knee and keep the heel down.'),
    st('Ankle-on-knee glute stretch', 'On your back, ankle over the other knee, pull that leg in.'),
    st('Pigeon stretch', 'Front shin across, back leg long, then lower your chest over the front leg.'),
    st('90/90 hip stretch', 'Both knees at right angles, one in front, one to the side. Lean over the front shin.'),
    st('Knee across the body', 'On your back, draw one knee over to the other side.'),
    st('Child’s pose', 'Sit back on your heels and reach your arms far forward.'),
    st('Cat stretch', 'On all fours, slowly round your back, then let it sink.'),
    st('Cobra stretch', 'On your front, press up on your hands and let the hips stay down.'),
    st('Open book rotation', 'On your side, knees bent, sweep the top arm open and follow it with your eyes.'),
    st('Thread the needle', 'On all fours, slide one arm under your body until the shoulder rests down.'),
    st('Overhead lat stretch', 'Hold something fixed, drop your hips back and reach long.'),
    st('Dead hang', 'Hang from a bar with straight arms. Let your feet help if you need.'),
    st('Chest and shoulder stretch', 'Arm behind you on a wall or frame, turn your body away until you feel it.'),
    st('Hands-behind-head chest stretch', 'Hands behind your head, draw the elbows back and lift the chest.'),
    st('Standing biceps stretch', 'Arms straight behind you, palms down, raise them until you feel it.'),
    st('Cross-body shoulder stretch', 'Pull a straight arm across your chest.'),
    st('Overhead triceps stretch', 'Elbow up, hand down your back, help gently with the other.'),
    st('Upper back stretch', 'Clasp your hands in front and push them away, chin down.'),
    st('Side neck stretch', 'Ear towards shoulder, very gently.'),
    st('Levator scapulae stretch', 'Turn your nose towards one armpit and let the head drop. Very gently.'),
    st('Neck forward bend', 'Chin towards chest, hands resting lightly on the head. Do not pull.'),
    st('Forearm stretch', 'Kneel with palms down, fingers towards you, and lean back a little.'),
    st('Standing side bend stretch', 'Reach one arm up and over, hips still.'),
    // Moving drills
    st('World’s greatest stretch', 'Long lunge, elbow to the floor, then rotate open.'),
    st('Inchworm', 'Walk your hands out to a plank and your feet back up to them.'),
    st('Arm circles', 'Small to large, both directions.'),
    st('Front leg swings', 'Hold a support and swing loosely, a little higher each time.'),
    st('Side leg swings', 'Swing across your body and out again.'),
    st('Ankle knee-to-wall', 'Heel down, drive the front knee to the wall and back, then step a little further.'),
    st('Bodyweight squat', 'Slow, as deep as you can with your heels down.'),
    st('Cossack squat', 'Wide stance, sink over one leg while the other stays straight, then switch.'),
    st('Glute bridge', 'On your back, knees bent, lift the hips by squeezing the glutes.'),
    st('Cat-cow', 'On all fours, round and arch your back slowly with your breath.'),
    st('Scapular pull-up', 'Hang with straight arms, pull the shoulders down, then let them rise.'),
    st('Wall slide', 'Back against a wall (“wall angel”), slide the arms up and down, ribs down.'),
    // Strength
    st('Chin tuck', 'Draw your head straight back into a double chin, eyes level.'),
    st('Chin tuck head lift', 'On your back, tuck the chin, then lift the head just off the floor.'),
    st('Isometric neck extension', 'Hands behind your head, push back into them without moving.'),
    st('Prone Y and T raise', 'On your front, raise straight arms in a Y, then a T, thumbs up.'),
    st('Superman', 'On your front, lift chest and arms a little, neck long.'),
    st('Inverted row', 'Under a bar or sturdy table, pull your chest up, blades together.'),
    st('Face pull', 'Pull a rope or band to your forehead, elbows high, hands ending by your ears.'),
    st('Band pull-apart', 'Straight arms in front, pull the band to your chest.'),
    st('Reverse pec deck', 'Open your arms wide without shrugging.'),
    st('Band external rotation', 'Elbow at your side, rotate the forearm outwards.'),
    st('Romanian deadlift', 'Soft knees, hips back with a flat back until the hamstrings stop you, then stand.'),
    st('Bulgarian split squat', 'Back foot on a bench, sink straight down until the front thigh is level or lower.'),
    st('Copenhagen plank', 'Side plank with the top leg resting on a bench, lift the hips.'),
    st('Nordic hamstring curl', 'Kneel with ankles held and lower yourself forward as slowly as you can.'),
    st('Standing calf raise', 'All the way down, pause, then all the way up.'),
    st('Single-leg balance', 'Stand on one leg. Make it harder by closing your eyes or catching a ball.'),
    st('Pelvic tilt drill', 'On your back, knees bent: flatten your lower back into the floor, then arch it.'),
    st('Prone W raise', 'On your front, elbows bent in a W, lift the arms and squeeze the shoulder blades.'),
    st('Dead bug', 'On your back, lower the opposite arm and leg while the lower back stays down.'),
    st('Reverse crunch', 'On your back, curl the hips off the floor towards your ribs.'),
    st('Standing knee raise', 'Stand tall, lift one knee above hip height and hold it there.'),
    st('Hanging leg raise', 'Hang from a bar and raise your legs without swinging.'),
    st('Bird dog', 'On all fours, reach the opposite arm and leg out long and hold.'),
    st('Single-leg Romanian deadlift', 'On one leg, tip forward with a flat back as the other leg goes back.')
];

const moveNamed = (name: string): Move => MOVES.find(m => m.name === name) ?? st(name, '');

interface Area {
    name: string;
    /** The routine muscle it goes with. */
    muscle?: Muscle;
    parts: string[];
    /** One letter per part, as for the exercises; "-" means it does not reach that part. */
    ratings: Record<string, string>;
}

const area = (muscle: Muscle, ratings: Record<string, string>, ...parts: string[]): Area => {
    const name = MUSCLES[muscle].replace(/ \(.*\)$/, '');
    return { name, muscle, parts: parts.length ? parts : [name], ratings };
};

const extra = (name: string, part: string, ratings: Record<string, string>): Area => ({
    name,
    parts: [part],
    ratings
});

const AREAS: Area[] = [
    area(
        'quads',
        {
            'Couch stretch': 'SS',
            'Quad stretch on all fours': 'SA',
            'Side-lying quad stretch': 'AA',
            'Kneeling hip flexor stretch': 'B-'
        },
        'Rectus femoris',
        'Three vasti'
    ),
    area(
        'hamstrings',
        {
            'Lying hamstring stretch': 'S-',
            'Standing hamstring and calf stretch': 'A-',
            'Seated hamstring stretch': 'A-',
            'Straddle stretch': 'B-'
        },
        'Long heads',
        'Short head'
    ),
    area('glutes', {
        'Ankle-on-knee glute stretch': 'S',
        'Pigeon stretch': 'S',
        '90/90 hip stretch': 'A',
        'Knee across the body': 'B'
    }),
    area(
        'calves',
        { 'Wall calf stretch': 'SB', 'Soleus stretch': 'BS', 'Standing hamstring and calf stretch': 'B-' },
        'Gastrocnemius',
        'Soleus'
    ),
    area(
        'chest',
        { 'Chest and shoulder stretch': 'AS', 'Hands-behind-head chest stretch': 'BA' },
        'Upper chest',
        'Middle and lower'
    ),
    area('lats', {
        'Overhead lat stretch': 'S',
        'Dead hang': 'A',
        'Child’s pose': 'B',
        'Overhead triceps stretch': 'C'
    }),
    area('upperback', { 'Upper back stretch': 'A', 'Thread the needle': 'A', 'Child’s pose': 'C' }),
    area('lowerback', { 'Child’s pose': 'A', 'Knee across the body': 'A', 'Cat stretch': 'B' }),
    area('frontdelts', { 'Chest and shoulder stretch': 'A', 'Standing biceps stretch': 'A' }),
    area('sidedelts', { 'Cross-body shoulder stretch': 'B' }),
    area('reardelts', { 'Cross-body shoulder stretch': 'A' }),
    area(
        'biceps',
        { 'Standing biceps stretch': 'SAB', 'Chest and shoulder stretch': 'AAB' },
        'Long head',
        'Short head',
        'Brachialis'
    ),
    area('triceps', { 'Overhead triceps stretch': 'SBB' }, 'Long head', 'Lateral head', 'Medial head'),
    area('traps', { 'Side neck stretch': 'S', 'Levator scapulae stretch': 'B' }),
    area('forearms', { 'Forearm stretch': 'S--' }, 'Flexors', 'Extensors', 'Brachioradialis'),
    area('abs', { 'Cobra stretch': 'A' }),
    area('obliques', { 'Standing side bend stretch': 'A' }),
    extra('Hip flexors', 'Hip flexors', { 'Couch stretch': 'S', 'Kneeling hip flexor stretch': 'S' }),
    extra('Inner thigh', 'Inner thigh', { 'Frog stretch': 'S', 'Straddle stretch': 'S', 'Butterfly stretch': 'A' }),
    extra('Neck', 'Neck', { 'Levator scapulae stretch': 'A', 'Side neck stretch': 'A', 'Neck forward bend': 'B' }),
    extra('Mid-back rotation', 'Thoracic spine', { 'Open book rotation': 'S', 'Thread the needle': 'A' }),
    extra('Warm-up (moving)', 'Warm-up', {
        'World’s greatest stretch': 'S',
        'Front leg swings': 'A',
        'Side leg swings': 'A',
        'Bodyweight squat': 'A',
        'Ankle knee-to-wall': 'A',
        'Cossack squat': 'A',
        'Scapular pull-up': 'A',
        'Wall slide': 'A',
        Inchworm: 'A',
        'Glute bridge': 'B',
        'Cat-cow': 'B',
        'Arm circles': 'B'
    })
];

// What the reader can ask for, in the order shown
export const STRETCH_NEEDS = {
    head: 'Head forward',
    back: 'Rounded shoulders and upper back',
    apt: 'Anterior pelvic tilt',
    ppt: 'Posterior pelvic tilt',
    general: 'Flexibility',
    front: 'Front split',
    middle: 'Middle split',
    warmup: 'Warm-up',
    injury: 'Fewer injuries',
    cooldown: 'Cool-down for my training'
} as const;

export type Need = keyof typeof STRETCH_NEEDS;

/** The pelvis cannot tip both ways, so picking one tilt drops the other. */
export function toggleNeed(needs: Set<string>, need: string): void {
    if (needs.delete(need) || !Object.hasOwn(STRETCH_NEEDS, need)) return;
    if (need === 'apt') needs.delete('ppt');
    if (need === 'ppt') needs.delete('apt');
    needs.add(need);
}

interface Advice {
    answer: string;
    worth: string[];
    waste: Array<[string, string]>;
}

const POSTURE_SKIP: Array<[string, string]> = [
    ['Only stretching', 'Stretching alone did not change posture in studies. Strength did.'],
    ['Holding yourself stiff all day', 'Posture is only weakly linked to pain. Change position often.'],
    ['Dead hangs to fix it', 'Good for grip and shoulders, but no research shows a lasting change to the spine.']
];

const TILT_SKIP: Array<[string, string]> = [
    ['Chasing a perfectly level pelvis', 'Some tilt is normal: most people without any pain have it.'],
    ['Expecting a new angle in weeks', 'Exercise has not been shown to change the pelvis angle much.'],
    ['Stretching alone', 'Pair it with the strength work, or little happens.']
];

/** What each choice can honestly promise. */
const ADVICE: Record<Need, Advice> = {
    head: {
        answer: 'Worth it. Neck strength moves the head back a few degrees over two months or so.',
        worth: ['Chin tucks most days', 'Raising your screen to eye height'],
        waste: POSTURE_SKIP
    },
    back: {
        answer: 'Worth it. Strengthening the upper back reduces the curve. Give it at least 8 weeks.',
        worth: ['Rows and raises that get heavier', 'Changing position often'],
        waste: POSTURE_SKIP
    },
    apt: {
        answer: 'Manage your expectations: this evens out hip flexor length and glute and ab strength, but the angle may barely move.',
        worth: ['Glutes and abs, trained properly', 'Hip flexor stretch', 'Standing up often'],
        waste: TILT_SKIP
    },
    ppt: {
        answer: 'Manage your expectations: this loosens the back of the legs and strengthens hips and lower back, but the angle may barely move.',
        worth: ['Hip flexor and lower back strength', 'Hamstring stretch', 'Not slumping for hours'],
        waste: TILT_SKIP
    },
    general: {
        answer: 'Stretching gives you more range of motion. Lifting through a full range does about as much.',
        worth: ['A clear but easy pull', 'Little and often'],
        waste: [['Forcing into pain', 'It does not speed anything up.']]
    },
    front: {
        answer: 'Worth it. Expect months.',
        worth: ['Warm up first', 'Strength in the new range'],
        waste: [['Dropping into the split cold', 'It risks a strain and builds little.']]
    },
    middle: {
        answer: 'It helps, but the shape of your hips sets the limit. Stop if the outside of the hip pinches.',
        worth: ['Knees bent and straight, both', 'Inner thigh strength'],
        waste: [['Forcing wider', 'A bony stop does not stretch.']]
    },
    warmup: {
        answer: 'Move rather than hold, then do 2–3 lighter sets of your first lift.',
        worth: ['Raising your pulse first', 'Moving what you are about to use'],
        waste: [['Holds over 60 s before lifting', 'They can take a little strength away for a while.']]
    },
    injury: {
        answer: 'Stretching does not lower your overall injury risk. These strength exercises do, for the places they train.',
        worth: ['Raising training load slowly', 'Enough sleep'],
        waste: [['Stretching to prevent injuries', 'No clear effect on the total.']]
    },
    cooldown: {
        answer: 'Optional. It keeps your range, but does nothing for soreness or recovery.',
        worth: ['Only if you enjoy it or want the range'],
        waste: [['Stretching to avoid soreness', 'The difference is too small to notice.']]
    }
};

type Phase = 'warm' | 'strength' | 'hold';

const PHASES: Array<[Phase, string, string]> = [
    ['warm', 'Warm-up: dynamic', 'Before training, or first in the session below. Keep moving, do not hold.'],
    ['strength', 'Strength', '2–3 days a week. Make it harder over time.'],
    ['hold', 'Static stretches', 'After training or in the evening, at least 3 days a week.']
];

/** One place in the routine: filled by the first of its moves that the equipment allows. */
interface Slot {
    id: string;
    title: string;
    phase: Phase;
    moves: string[];
}

const slot = (id: string, title: string, phase: Phase, ...moves: string[]): Slot => ({ id, title, phase, moves });

// Shared between choices, so that asking for two does not list a place twice
const NECK = slot('neck', 'Neck', 'strength', 'Chin tuck', 'Chin tuck head lift', 'Isometric neck extension');
const UPPER_BACK = slot('upperback', 'Upper back', 'strength', 'Prone Y and T raise', 'Superman');
const PULL = slot('pull', 'Pulling', 'strength', 'Inverted row');
const SHOULDERS = slot(
    'shoulders',
    'Back of the shoulders',
    'strength',
    'Face pull',
    'Band pull-apart',
    'Reverse pec deck',
    'Prone W raise',
    'Band external rotation'
);
const HIP_FRONT = slot('hipfront', 'Front of the hips', 'hold', 'Couch stretch', 'Kneeling hip flexor stretch');
const HAMSTRINGS = slot(
    'hamstrings',
    'Back of the thighs',
    'hold',
    'Lying hamstring stretch',
    'Seated hamstring stretch',
    'Standing hamstring and calf stretch'
);
const GLUTE_STRETCH = slot('glutestretch', 'Glutes', 'hold', 'Ankle-on-knee glute stretch', 'Pigeon stretch');
const PELVIS = slot('pelvis', 'Pelvis control', 'warm', 'Pelvic tilt drill', 'Cat-cow');
const FRONT_SWING = slot('frontswing', 'Hips, front and back', 'warm', 'Front leg swings');
const SIDE_SWING = slot('sideswing', 'Hips, side to side', 'warm', 'Side leg swings');
const GROIN = slot('groin', 'Groin strength', 'strength', 'Copenhagen plank');

const SLOTS: Record<Exclude<Need, 'cooldown'>, Slot[]> = {
    head: [NECK],
    back: [UPPER_BACK, PULL, SHOULDERS, slot('midback', 'Mid-back', 'warm', 'Open book rotation', 'Wall slide')],
    apt: [
        PELVIS,
        slot('glutes', 'Glutes', 'strength', 'Glute bridge'),
        slot('abs', 'Abs', 'strength', 'Dead bug', 'Reverse crunch'),
        HIP_FRONT
    ],
    ppt: [
        PELVIS,
        slot('hipflexors', 'Hip flexors', 'strength', 'Standing knee raise', 'Hanging leg raise'),
        slot('lowback', 'Lower back', 'strength', 'Bird dog', 'Superman'),
        HAMSTRINGS,
        GLUTE_STRETCH
    ],
    general: [
        HIP_FRONT,
        HAMSTRINGS,
        GLUTE_STRETCH,
        slot('chest', 'Chest', 'hold', 'Chest and shoulder stretch', 'Hands-behind-head chest stretch'),
        slot('lats', 'Lats', 'hold', 'Overhead lat stretch', 'Child’s pose', 'Dead hang'),
        slot('calves', 'Calves', 'hold', 'Wall calf stretch', 'Soleus stretch')
    ],
    front: [
        FRONT_SWING,
        slot('rdl', 'Hamstrings while long', 'strength', 'Romanian deadlift', 'Single-leg Romanian deadlift'),
        slot('splitsquat', 'Both hips', 'strength', 'Bulgarian split squat'),
        HIP_FRONT,
        HAMSTRINGS
    ],
    middle: [
        SIDE_SWING,
        slot('cossack', 'Inner thigh, moving', 'warm', 'Cossack squat'),
        GROIN,
        slot('frog', 'Inner thigh, knees bent', 'hold', 'Frog stretch', 'Butterfly stretch'),
        slot('straddle', 'Inner thigh, knees straight', 'hold', 'Straddle stretch')
    ],
    warmup: [
        slot('whole', 'Whole body', 'warm', 'World’s greatest stretch', 'Inchworm'),
        slot('squat', 'Squat', 'warm', 'Bodyweight squat'),
        slot('ankle', 'Ankles', 'warm', 'Ankle knee-to-wall'),
        FRONT_SWING,
        SIDE_SWING,
        slot('shoulderwarm', 'Shoulders', 'warm', 'Wall slide', 'Arm circles', 'Scapular pull-up')
    ],
    injury: [
        slot('nordic', 'Hamstrings', 'strength', 'Nordic hamstring curl'),
        GROIN,
        slot('balance', 'Ankles', 'strength', 'Single-leg balance'),
        slot('achilles', 'Calves and Achilles', 'strength', 'Standing calf raise')
    ]
};

/** Any one of these is enough; a move not listed needs nothing but the floor, a wall or a chair. */
const GEAR: Record<string, Equipment[]> = {
    'Face pull': ['bands', 'cable'],
    'Band pull-apart': ['bands'],
    'Reverse pec deck': ['machine'],
    'Band external rotation': ['bands', 'cable'],
    'Scapular pull-up': ['pullup'],
    'Dead hang': ['pullup'],
    'Hanging leg raise': ['pullup'],
    'Romanian deadlift': ['dumbbell', 'barbell']
};

/** Tier and dose of each move in the routine. */
const META: Record<string, ['S' | 'A' | 'B' | 'C', string]> = {
    'Chin tuck': ['S', '2–3 × 10, hold 5 s, most days'],
    'Chin tuck head lift': ['A', '2 × 8, hold 5 s'],
    'Isometric neck extension': ['B', '2 × 8, hold 10 s'],
    'Prone Y and T raise': ['S', '3 × 10'],
    Superman: ['A', '3 × 10, hold 3 s'],
    'Inverted row': ['S', '3 × 8–12'],
    'Face pull': ['S', '3 × 12–15'],
    'Band pull-apart': ['A', '3 × 15–20'],
    'Reverse pec deck': ['A', '3 × 12–15'],
    'Prone W raise': ['A', '3 × 12'],
    'Band external rotation': ['B', '2 × 15 per side'],
    'Open book rotation': ['A', '8 slow per side'],
    'Pelvic tilt drill': ['S', '10 slow'],
    'Cat-cow': ['A', '10 slow'],
    'Glute bridge': ['S', '3 × 12, hold 2 s'],
    'Dead bug': ['S', '3 × 8 per side'],
    'Reverse crunch': ['A', '3 × 10'],
    'Standing knee raise': ['S', '3 × 10 per side, hold 2 s'],
    'Hanging leg raise': ['A', '3 × 8–12'],
    'Bird dog': ['S', '3 × 8 per side'],
    'Couch stretch': ['S', '2–3 × 45 s per side'],
    'Kneeling hip flexor stretch': ['A', '2–3 × 45 s per side'],
    'Lying hamstring stretch': ['S', '2–3 × 45 s per side'],
    'Seated hamstring stretch': ['A', '2–3 × 45 s'],
    'Standing hamstring and calf stretch': ['A', '2–3 × 45 s per side'],
    'Ankle-on-knee glute stretch': ['S', '2 × 30 s per side'],
    'Pigeon stretch': ['A', '2 × 30 s per side'],
    'Chest and shoulder stretch': ['S', '2 × 30 s per side'],
    'Hands-behind-head chest stretch': ['B', '2 × 30 s'],
    'Overhead lat stretch': ['S', '2 × 30 s'],
    'Child’s pose': ['B', '2 × 30 s'],
    'Dead hang': ['B', '2 × 20–30 s'],
    'Wall calf stretch': ['S', '2 × 30 s per side'],
    'Soleus stretch': ['A', '2 × 30 s per side'],
    'Romanian deadlift': ['S', '3 × 8'],
    'Single-leg Romanian deadlift': ['A', '3 × 8 per side'],
    'Bulgarian split squat': ['S', '3 × 8 per side'],
    'Copenhagen plank': ['S', '2 × 20 s per side'],
    'Frog stretch': ['S', '3 × 45–60 s'],
    'Butterfly stretch': ['B', '3 × 45 s'],
    'Straddle stretch': ['S', '3 × 45–60 s'],
    'Front leg swings': ['S', '10 per side'],
    'Side leg swings': ['S', '10 per side'],
    'Cossack squat': ['S', '6 per side'],
    'World’s greatest stretch': ['S', '5 per side'],
    Inchworm: ['A', '6'],
    'Bodyweight squat': ['S', '10'],
    'Ankle knee-to-wall': ['S', '10 per side'],
    'Wall slide': ['A', '10'],
    'Arm circles': ['B', '10 each way'],
    'Scapular pull-up': ['A', '8'],
    'Nordic hamstring curl': ['S', '2–3 × 5'],
    'Single-leg balance': ['A', '3 × 30 s per side'],
    'Standing calf raise': ['B', '3 × 10']
};

const DYNAMIC = new Set([
    'World’s greatest stretch',
    'Inchworm',
    'Arm circles',
    'Front leg swings',
    'Side leg swings',
    'Ankle knee-to-wall',
    'Bodyweight squat',
    'Cossack squat',
    'Cat-cow',
    'Cat stretch',
    'Scapular pull-up',
    'Wall slide',
    'Open book rotation',
    'Pelvic tilt drill'
]);

const STRENGTH = new Set([
    'Chin tuck',
    'Chin tuck head lift',
    'Isometric neck extension',
    'Prone Y and T raise',
    'Prone W raise',
    'Superman',
    'Inverted row',
    'Face pull',
    'Band pull-apart',
    'Reverse pec deck',
    'Band external rotation',
    'Glute bridge',
    'Dead bug',
    'Reverse crunch',
    'Standing knee raise',
    'Hanging leg raise',
    'Bird dog',
    'Romanian deadlift',
    'Single-leg Romanian deadlift',
    'Bulgarian split squat',
    'Copenhagen plank',
    'Nordic hamstring curl',
    'Single-leg balance',
    'Standing calf raise'
]);

/** Says whether a move is a stretch at all, and if so whether it is held or moving. */
function kind(name: string): string {
    if (STRENGTH.has(name)) return '<b class="wp-kind is-strength">Strength</b>';
    return DYNAMIC.has(name)
        ? '<b class="wp-kind is-dynamic">Dynamic stretch</b>'
        : '<b class="wp-kind is-static">Static stretch</b>';
}

/** How well a stretch does per part of an area; empty when it does nothing there. */
const rating = (a: Area, name: string): string => a.ratings[name] ?? '';
const score = (a: Area, name: string, part: number): number => points(rating(a, name)[part] ?? '-');

/** The parts that some stretch reaches; the others cannot count against any. */
const reachable = (a: Area): number[] =>
    a.parts.map((_, i) => i).filter(i => Object.keys(a.ratings).some(n => score(a, n, i)));

const tierOf = (a: Area, name: string): string => overall(reachable(a).map(i => score(a, name, i))) ?? 'C';

const dots = (a: Area, name: string): string =>
    `<span class="wp-meters">${a.parts.map((part, i) => meter(part, rating(a, name)[i] ?? '-')).join('')}</span>`;

/** The area's stretches, best first. */
const rankedIn = (a: Area): Move[] => {
    const total = (s: Move): number => a.parts.reduce((sum, _, i) => sum + score(a, s.name, i), 0);
    const worst = (s: Move): number => Math.min(...reachable(a).map(i => score(a, s.name, i)));
    return MOVES.filter(s => rating(a, s.name)).sort((x, y) => worst(y) - worst(x) || total(y) - total(x));
};

/** What a card says about its move. */
interface Shown {
    name: string;
    tier: string;
    meters: string;
    lines: string[];
}

const formTip = (name: string): string =>
    TIPS[name] ?? [moveNamed(name).how, STRETCH_TIPS[name]].filter(Boolean).join(' ');

const facts = (m: Shown): string =>
    `<span>${tierMark(m.tier)}<strong>${esc(m.name)}</strong></span>${m.lines.map(line => `<span>${line}</span>`).join('')}${m.meters}`;

/** The one to do: the same card as in the Strength week, with its video and form tip. */
function picked(m: Shown, removeKey?: string): string {
    const remove = removeKey ? ` data-wp="stretchadd:${esc(removeKey)}"` : '';
    const hint = removeKey ? `<button type="button" class="wp-hint"${remove}>Press to hide again</button>` : '';
    const shots = photos(m.name);
    return `<div class="wp-pick${removeKey ? ' is-added' : ''}"${remove}>
        <a class="wp-media${shots ? '' : ' is-plain'}" href="${videoOf(m.name)}" target="_blank" rel="noopener noreferrer" aria-label="Watch ${esc(m.name)}">${shots}<span class="wp-play">▶ Watch</span></a>
        <div class="wp-info">${facts(m)}${hint}</div>
        <p class="wp-tip"><strong>Form</strong>${esc(formTip(m.name))}</p></div>`;
}

/** An alternative: faded, and pressing it brings it up in full. */
const offered = (m: Shown, addKey: string): string =>
    `<button type="button" class="wp-pick is-off" data-wp="stretchadd:${esc(addKey)}">${photos(m.name)}<span class="wp-info">${facts(m)}
        <span class="visually-hidden">Press to add</span></span></button>`;

interface View {
    open: Set<string>;
    /** Closed headings. */
    folded: Set<string>;
    /** Alternatives that were pressed. */
    added: Set<string>;
}

/** A heading with what to do, and the alternatives behind a button. */
function row(key: string, title: string, main: Shown[], others: Shown[], view: View): string {
    const own = (m: Shown): string => `${key}/${m.name}`;
    const optional = others.filter(m => !view.added.has(own(m))).length;
    const more = optional
        ? moreButton(key, optional > 1 ? `Show ${String(optional)} alternatives` : 'Show alternative', view.open)
        : '';
    const cards = [
        ...main.map(m => picked(m)),
        ...others.map(m => (view.added.has(own(m)) ? picked(m, own(m)) : offered(m, own(m))))
    ];
    return `<h5>${title}</h5><div class="wp-pair${view.open.has(`alt:${key}`) ? ' is-alts' : ''}">${cards.join('')}${more}</div>`;
}

/** A part that folds away, as the parts of a Strength session do. */
const block = (id: string, title: string, body: string, view: View): string =>
    `<details class="wp-block" data-block="${esc(id)}"${view.folded.has(id) ? '' : ' open'}><summary><h4>${title}</h4></summary>${body}</details>`;

/** One stretch for the whole muscle when it reaches every part well, else the best one for each part. */
function picksFor(a: Area): Move[] {
    const list = rankedIn(a);
    const [top] = list;
    if (!top) return [];
    const parts = reachable(a);
    if (parts.every(i => score(a, top.name, i) >= 3)) return [top];
    return [
        ...new Set(parts.map(i => list.reduce((b, s) => (score(a, s.name, i) > score(a, b.name, i) ? s : b), top)))
    ];
}

export interface Session {
    name: string;
    muscles: Muscle[];
}

function fromRoutine(sessions: Session[], view: View): string {
    const days = sessions.map(session => {
        const rows = [...new Set(session.muscles)].flatMap(muscle => {
            const a = AREAS.find(x => x.muscle === muscle);
            if (!a) return [];
            const main = picksFor(a);
            if (!main.length) return [];
            const shown = (s: Move): Shown => ({
                name: s.name,
                tier: tierOf(a, s.name),
                meters: dots(a, s.name),
                lines: [kind(s.name), '2 × 30 s']
            });
            const others = rankedIn(a).filter(s => !main.includes(s));
            const key = `stretch/routine/${session.name}/${muscle}`;
            return [row(key, a.name, main.map(shown), others.map(shown), view)];
        });
        return block(`stretch routine ${session.name}`, session.name, rows.join(''), view);
    });
    return `<p class="wp-note">Optional, for flexibility only. Matched to your routine, after training.</p><div class="wp-blocks">${days.join('')}</div>`;
}

/** The chosen needs merged into one routine: everything shown is to be done. */
function routine(needs: Need[], equipment: Equipment[], view: View): string {
    const places = new Map<string, { slot: Slot; wanted: Need[] }>();
    for (const need of needs) {
        if (need === 'cooldown') continue;
        for (const s of SLOTS[need]) {
            const found = places.get(s.id);
            if (found) found.wanted.push(need);
            else places.set(s.id, { slot: s, wanted: [need] });
        }
    }
    const allowed = (name: string): boolean => GEAR[name]?.some(item => equipment.includes(item)) ?? true;

    const phases = PHASES.map(([phase, title, note]) => {
        const rows = [...places.values()]
            .filter(place => place.slot.phase === phase)
            .map(({ slot: s, wanted }) => {
                // Splits are won with longer holds than the rest
                const long = phase === 'hold' && wanted.some(n => n === 'front' || n === 'middle');
                const [main, ...others] = s.moves.filter(allowed).map((name): Shown => {
                    const [tier, dose] = META[name] ?? ['C', ''];
                    return {
                        name,
                        tier,
                        meters: `<span class="wp-meters">${meter(s.title, tier)}</span>`,
                        lines: [kind(name), long ? '3–4 × 45–60 s per side' : dose]
                    };
                });
                if (!main) return '';
                const why = wanted.map(n => STRETCH_NEEDS[n].toLowerCase()).join(', ');
                return row(`stretch/plan/${s.id}`, `${s.title} <small>for ${why}</small>`, [main], others, view);
            })
            .join('');
        return rows ? block(`stretch ${phase}`, title, `<p class="wp-note">${note}</p>${rows}`, view) : '';
    }).join('');
    return phases ? `<div class="wp-blocks">${phases}</div>` : '';
}

function advice(needs: Need[], open: Set<string>): string {
    const answers = needs.map(n => `<p><strong>${STRETCH_NEEDS[n]}:</strong> ${ADVICE[n].answer}</p>`).join('');
    const worth = [...new Set(needs.flatMap(n => ADVICE[n].worth))];
    const waste = [...new Map(needs.flatMap(n => ADVICE[n].waste))];
    const key = 'stretch/advice';
    return `<div class="wp-how">${answers}</div>
        <details class="wp-muscle" data-key="${key}"${open.has(key) ? ' open' : ''}>
            <summary><strong>Worth knowing</strong><span>what helps and what to skip</span></summary>
            <div class="wp-split">
                <div class="wp-do"><h3>✓ Worth your time</h3><ul>${worth.map(w => `<li>${w}</li>`).join('')}</ul></div>
                <div class="wp-dont"><h3>✕ Skip</h3><ul>${waste.map(([what, why]) => `<li><strong>${what}.</strong> ${why}</li>`).join('')}</ul></div>
            </div>
        </details>`;
}

function tierList(open: Set<string>): string {
    return [...AREAS]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(a => {
            const list = rankedIn(a);
            const key = `stretch/${a.name}`;
            const entries = list.map(s => {
                const own = `${key}/${s.name}`;
                return `<details class="wp-exercise" data-key="${esc(own)}"${open.has(own) ? ' open' : ''}>
                    <summary>${tierMark(tierOf(a, s.name))}<strong>${esc(s.name)}</strong> ${kind(s.name)}</summary>
                    ${photos(s.name)}
                    ${dots(a, s.name)}
                    <dl>
                        <dt>How</dt><dd>${s.how}</dd>
                        <dt>Tip</dt><dd>${esc(TIPS[s.name] ?? STRETCH_TIPS[s.name] ?? '')}</dd>
                        <dt>Watch</dt><dd><a href="${videoOf(s.name)}" target="_blank" rel="noopener noreferrer">Videos of the form</a></dd>
                    </dl>
                </details>`;
            });
            return `<details class="wp-muscle" data-key="${esc(key)}"${open.has(key) ? ' open' : ''}>
                <summary><strong>${a.name}</strong><span>${esc(list[0]?.name ?? '')}</span></summary>
                ${entries.join('')}
            </details>`;
        })
        .join('');
}

const fact = (title: string, text: string): string => `<div><h3>${title}</h3><p>${text}</p></div>`;

const FACTS = [
    fact('Good for', 'Range of motion, with regular holds.'),
    fact('Not for', 'Posture, injuries, soreness, recovery or muscle growth.'),
    fact('Sore muscles?', 'Raise training volume slowly, sleep 7–9 hours and keep moving lightly.'),
    fact('More muscle?', 'Lift through the full range, close to failure. Stretching is not the way.'),
    fact('How hard', 'A clear but easy pull. Breathe, don’t bounce.'),
    fact('Before lifting', 'Keep holds short.'),
    fact('Stop if', 'Sharp pain, numbness or joint pain. See a physio if it stays.')
].join('');

export function renderStretching(
    needs: Set<string>,
    equipment: Equipment[],
    sessions: Session[],
    open: Set<string>,
    folded: Set<string>,
    added: Set<string>
): string {
    const view: View = { open, folded, added };
    const chosen = (Object.keys(STRETCH_NEEDS) as Need[]).filter(n => needs.has(n));
    const chips = (Object.entries(STRETCH_NEEDS) as Array<[Need, string]>)
        .map(
            ([id, label]) =>
                `<button type="button" class="preset-chip-btn${needs.has(id) ? ' active' : ''}" data-wp="need:${id}" aria-pressed="${String(needs.has(id))}">${label}</button>`
        )
        .join('');
    const gear = (Object.keys(EQUIPMENT) as Equipment[])
        .filter(e => Object.values(GEAR).some(list => list.includes(e)))
        .map(
            e =>
                `<button type="button" class="preset-chip-btn${equipment.includes(e) ? ' active' : ''}" data-wp="equipment:${e}" aria-pressed="${String(equipment.includes(e))}">${icon(e)}${EQUIPMENT[e]}</button>`
        )
        .join('');
    const body = chosen.length
        ? `<h2>Your routine</h2>
            <p class="wp-note">Do every card shown. “Show alternative” is only for swapping or adding.</p>
            ${advice(chosen, open)}
            ${routine(chosen, equipment, view)}
            ${needs.has('cooldown') ? `<h3>Cool-down after each training day</h3>${fromRoutine(sessions, view)}` : ''}`
        : '<p class="wp-note">Pick at least one thing to improve.</p>';
    return `<section class="card wp-card" aria-label="Your stretching setup">
            <span class="wp-label">What do you want to improve? (pick any)</span>${menu('stretch-needs', chips)}
            <span class="wp-label">Equipment (none means bodyweight)</span>${menu('stretch-gear', gear)}
        </section>
        <section class="card wp-card" aria-label="Your stretching routine">${body}</section>
        <section class="card wp-card" aria-label="Stretch tier lists">
            <h2>Best stretches per muscle</h2>
            <p class="wp-note">For looking things up. S is best, C a fallback. Five dots is a full stretch.</p>
            <div>${tierList(open)}</div>
        </section>
        <section class="card wp-guide" aria-label="Stretching basics">${FACTS}</section>`;
}
