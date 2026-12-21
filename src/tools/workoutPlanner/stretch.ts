/**
 * The stretching side of the planner. For each goal: whether it is worth it, what to do, what to skip and a tier list.
 * Below that, the stretches ranked per muscle. Rankings are judged from anatomy and how direct the evidence is, not
 * measured head to head.
 *
 * Sources: the 2025 Delphi consensus and Ingram's 2025 dose meta-analysis (stretching), Warneke 2024 (posture:
 * strengthening changes neck and upper back, stretching does not), Lauersen 2014 and van Dyk 2019 (injuries), the
 * 2011 Cochrane review (soreness).
 */

import { menu, moreButton } from './menu';
import { escapeHtml as esc } from '../../core/dom';
import { MUSCLES, type Muscle } from './data';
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
    st('Single-leg balance', 'Stand on one leg. Make it harder by closing your eyes or catching a ball.')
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
    area('lats', { 'Overhead lat stretch': 'S', 'Dead hang': 'A', 'Child’s pose': 'B', 'Overhead triceps stretch': 'C' }),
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

// What stretching does well comes first, what it does not do comes last
export const STRETCH_TABS = {
    general: 'Flexibility',
    front: 'Front split',
    middle: 'Middle split',
    warmup: 'Warm-up',
    posture: 'Better posture',
    injury: 'Fewer injuries',
    soreness: 'Less soreness',
    muscle: 'Muscle growth',
    routine: 'For your routine'
} as const;

export type StretchTab = keyof typeof STRETCH_TABS;
type GoalId = Exclude<StretchTab, 'routine'>;

/** Is static stretching worth it for the goal? */
const VERDICTS = { yes: 'Worth it', partly: 'Only partly', no: 'Waste of time' } as const;

interface Pick {
    name: string;
    tier: 'S' | 'A' | 'B' | 'C';
    /** What it is for, shown beside the dots. */
    target: string;
    dose: string;
    why: string;
}

const pick = (name: string, tier: Pick['tier'], target: string, dose: string, why: string): Pick => ({
    name,
    tier,
    target,
    dose,
    why
});

interface Group {
    title: string;
    note?: string;
    picks: Pick[];
}

interface Goal {
    verdict: keyof typeof VERDICTS;
    /** The answer in one line. */
    answer: string;
    minimum: string;
    best: string;
    /** What is worth the time, and what is not: [thing, reason]. */
    worth: string[];
    waste: Array<[string, string]>;
    groups: Group[];
}

const GOALS: Record<GoalId, Goal> = {
    general: {
        verdict: 'yes',
        answer: 'Stretching gives you more range of motion. Lifting through a full range does about as much.',
        minimum: '2 × 30 s per muscle, 3 days a week.',
        best: 'About 10 minutes per muscle a week. More adds little.',
        worth: ['Hold at a clear but easy pull', 'Only the places where you lack range', 'Do it often, not hard'],
        waste: [
            ['Stretching everything', 'A muscle that already moves enough gains you nothing you will use.'],
            ['Forcing into pain', 'Pain does not speed it up.'],
            ['Once a week, very long', 'Regular short bouts beat one marathon.']
        ],
        groups: [
            {
                title: 'Start here',
                note: 'The places that most often limit people. About 10 minutes in total.',
                picks: [
                    pick('Couch stretch', 'S', 'Hip flexors', '2 × 30–60 s per side', 'Hips and quads in one.'),
                    pick('Lying hamstring stretch', 'S', 'Hamstrings', '2 × 30–60 s per side', 'Easy to control.'),
                    pick('Chest and shoulder stretch', 'S', 'Chest', '2 × 30 s per side', 'Opens the front.'),
                    pick('Wall calf stretch', 'S', 'Calves', '2 × 30 s per side', 'Helps deep squats and walking.'),
                    pick('Kneeling hip flexor stretch', 'A', 'Hip flexors', '2 × 30–60 s per side', 'Gentler.'),
                    pick('Seated hamstring stretch', 'A', 'Hamstrings', '2 × 30–60 s', 'No need to lie down.'),
                    pick('Hands-behind-head chest stretch', 'B', 'Chest', '2 × 30 s', 'Anywhere, even seated.'),
                    pick('Soleus stretch', 'A', 'Calves', '2 × 30 s per side', 'The lower calf muscle.')
                ]
            },
            {
                title: 'Add if you want more',
                picks: [
                    pick('Ankle-on-knee glute stretch', 'A', 'Glutes', '2 × 30 s per side', 'Hip rotation.'),
                    pick('Overhead lat stretch', 'A', 'Lats', '2 × 30 s', 'Arms overhead with less arching.'),
                    pick('Open book rotation', 'A', 'Mid-back', '8 slow per side', 'Turning, for sport and desks.'),
                    pick('Butterfly stretch', 'B', 'Inner thigh', '2 × 30 s', 'For squat width and sitting.'),
                    pick('Pigeon stretch', 'A', 'Glutes', '2 × 30 s per side', 'A deeper one.'),
                    pick('Dead hang', 'B', 'Lats', '2 × 20–30 s', 'Also trains your grip.'),
                    pick('Thread the needle', 'B', 'Mid-back', '6 per side', 'Gentle rotation.'),
                    pick('Frog stretch', 'A', 'Inner thigh', '2 × 30 s', 'Wider and deeper.')
                ]
            }
        ]
    },
    front: {
        verdict: 'yes',
        answer: 'Stretching is the main tool. Expect months.',
        minimum: '3 × 45 s per stretch and side, 3 days a week.',
        best: '4 × 60 s per stretch and side, 3 days a week, then a few gentle tries at the split.',
        worth: ['Back hip and front hamstring, both', 'Warm up first', 'Strength in the new range'],
        waste: [
            ['Dropping into the split cold', 'It tests your range and risks a strain, it does not build much.'],
            ['Only hamstrings', 'The back leg’s hip flexors stop most people just as much.'],
            ['Bouncing', 'No faster, and harder to control.']
        ],
        groups: [
            {
                title: 'The main work',
                picks: [
                    pick('Couch stretch', 'S', 'Back leg', '3–4 × 45–60 s', 'The back hip and quad.'),
                    pick('Lying hamstring stretch', 'S', 'Front leg', '3–4 × 45–60 s', 'The front hamstring.'),
                    pick('Kneeling hip flexor stretch', 'A', 'Back leg', '3 × 45 s', 'Gentler than the couch.'),
                    pick('Standing hamstring and calf stretch', 'A', 'Front leg', '3 × 45 s', 'Easy to do anywhere.'),
                    pick('Wall calf stretch', 'B', 'Calves', '2 × 30 s', 'For pointing the front toes up.')
                ]
            },
            {
                title: 'Strength that holds the range',
                note: 'Twice a week, slow on the way down.',
                picks: [
                    pick('Romanian deadlift', 'S', 'Front leg', '3 × 8', 'Loads the hamstring while long.'),
                    pick('Bulgarian split squat', 'A', 'Both hips', '3 × 8 per side', 'Very close to the split shape.')
                ]
            }
        ]
    },
    middle: {
        verdict: 'partly',
        answer: 'It helps, but the shape of your hips sets the limit. Stop if the outside of the hip pinches.',
        minimum: '3 × 45 s per stretch, 3 days a week.',
        best: '4 × 60 s per stretch, 3 days a week, a little wider over weeks.',
        worth: ['Knees bent and straight, both', 'Turning the toes up to ease a pinch', 'Inner thigh strength'],
        waste: [
            ['Forcing wider', 'A bony stop does not stretch.'],
            ['A partner pushing you down', 'You lose control of how far is too far.']
        ],
        groups: [
            {
                title: 'The main work',
                picks: [
                    pick('Frog stretch', 'S', 'Bent knees', '3–4 × 45–60 s', 'Bent knees, hips open wide.'),
                    pick('Straddle stretch', 'S', 'Straight knees', '3–4 × 45–60 s', 'Straight knees, as in the split.'),
                    pick('Butterfly stretch', 'B', 'Bent knees', '3 × 45 s', 'An easy start.'),
                    pick('Seated hamstring stretch', 'B', 'Hamstrings', '2 × 45 s', 'Helps you lean forward.')
                ]
            },
            {
                title: 'Strength that holds the range',
                note: 'Ease off if the inner knee hurts.',
                picks: [
                    pick('Cossack squat', 'S', 'Inner thigh', '3 × 6 per side', 'Stretch and strength at once.'),
                    pick('Copenhagen plank', 'A', 'Inner thigh', '2 × 20 s per side', 'Strong adductors.')
                ]
            }
        ]
    },
    warmup: {
        verdict: 'partly',
        answer: 'Move rather than hold. Short holds are fine, long ones before lifting are not.',
        minimum: '5 minutes of easy moving, then lighter sets of your first lift.',
        best: 'The general drills, then the ones for today, then 2–3 warm-up sets.',
        worth: ['Raising your pulse', 'Moving the joints you are about to use', 'Lighter sets of the first lift'],
        waste: [
            ['Holds over 60 s per muscle', 'They can take a little strength away for a while.'],
            ['A 30 minute routine', 'You tire yourself before the training starts.']
        ],
        groups: [
            {
                title: 'Every session',
                picks: [
                    pick('World’s greatest stretch', 'S', 'Whole body', '5 per side', 'Hips, hamstrings and back.'),
                    pick('Inchworm', 'A', 'Whole body', '6', 'Hamstrings, shoulders and trunk.')
                ]
            },
            {
                title: 'Before legs',
                picks: [
                    pick('Bodyweight squat', 'S', 'Squat', '10', 'The movement itself.'),
                    pick('Ankle knee-to-wall', 'A', 'Ankles', '10 per side', 'Deeper squats.'),
                    pick('Front leg swings', 'A', 'Hips, front and back', '10 per side', 'Front and back of the thigh.'),
                    pick('Side leg swings', 'A', 'Hips, side to side', '10 per side', 'Inner and outer hip.'),
                    pick('Glute bridge', 'B', 'Glutes', '10', 'Gets the hips working.')
                ]
            },
            {
                title: 'Before upper body',
                picks: [
                    pick('Band pull-apart', 'S', 'Upper back', '15', 'Warms the back of the shoulder.'),
                    pick('Scapular pull-up', 'A', 'Shoulders', '8', 'Before pull-ups and rows.'),
                    pick('Wall slide', 'A', 'Shoulders', '10', 'Before pressing overhead.'),
                    pick('Arm circles', 'B', 'Shoulders', '10 each way', 'Quick and easy.')
                ]
            }
        ]
    },
    posture: {
        verdict: 'no',
        answer: 'Stretching alone does not change posture. Strength does, for the neck and upper back.',
        minimum: 'Chin tucks and one upper back exercise, 2 days a week.',
        best: 'One or two from each group, 3 days a week, getting harder over at least 8 weeks.',
        worth: ['Chin tucks', 'Rows, raises and face pulls', 'Changing position often'],
        waste: [
            ['Only stretching the chest', 'No change to posture in studies.'],
            ['Dead hangs to “decompress”', 'No research shows a lasting change to the spine.'],
            ['Holding yourself stiff all day', 'Posture is only weakly linked to pain.'],
            ['Chasing a perfect pelvis', 'Exercise barely changes lower back and pelvic angle.']
        ],
        groups: [
            {
                title: 'Head forward',
                note: 'Good support: neck exercise moves the head back a few degrees.',
                picks: [
                    pick('Chin tuck', 'S', 'Neck', '2–3 × 10, hold 5 s', 'The deep muscles that hold your head.'),
                    pick('Chin tuck head lift', 'A', 'Neck', '2 × 8, hold 5 s', 'Harder, once tucks are easy.'),
                    pick('Isometric neck extension', 'B', 'Neck', '2 × 8, hold 10 s', 'Back of the neck, no gear.')
                ]
            },
            {
                title: 'Rounded upper back',
                note: 'Good support: strengthening reduces the curve.',
                picks: [
                    pick('Prone Y and T raise', 'S', 'Upper back', '3 × 10', 'No gear needed.'),
                    pick('Inverted row', 'A', 'Upper back', '3 × 8–12', 'Easy to make heavier.'),
                    pick('Superman', 'A', 'Spine', '3 × 10, hold 3 s', 'The muscles that straighten you.'),
                    pick('Open book rotation', 'C', 'Mid-back', '2 × 8 per side', 'Freer movement, not strength.')
                ]
            },
            {
                title: 'Shoulders rolled forward',
                note: 'Moderate support, mostly from programmes that combine several of these.',
                picks: [
                    pick('Face pull', 'S', 'Shoulders', '3 × 12–15', 'Rear delts, traps and rotation.'),
                    pick('Band pull-apart', 'A', 'Shoulders', '3 × 15–20', 'Easy to do often.'),
                    pick('Reverse pec deck', 'A', 'Shoulders', '3 × 12–15', 'Simple to add weight.'),
                    pick('Band external rotation', 'B', 'Rotators', '2 × 15 per side', 'Small but useful muscles.'),
                    pick('Wall slide', 'B', 'Shoulders', '2 × 10', 'Wall angels. Little proof on their own.')
                ]
            }
        ]
    },
    injury: {
        verdict: 'no',
        answer: 'Stretching does not lower your overall injury risk. Strength training lowers it a lot.',
        minimum: 'Full-range strength work twice a week, and raise your training load gradually.',
        best: 'Add the exercises for the places your sport hurts.',
        worth: ['Strength training', 'Slow increases in load', 'A warm-up and enough sleep'],
        waste: [
            ['Stretching to prevent injuries', 'No clear effect on the total.'],
            ['Jumping from nothing to a lot', 'The classic way to get hurt.']
        ],
        groups: [
            {
                title: 'Exercises with proof behind them',
                picks: [
                    pick('Nordic hamstring curl', 'S', 'Hamstrings', '2–3 × 5', 'About halves hamstring injuries.'),
                    pick('Copenhagen plank', 'S', 'Groin', '2 × 8 per side', 'Fewer groin problems in football.'),
                    pick('Single-leg balance', 'A', 'Ankles', '3 × 30 s per side', 'Fewer ankle sprains.'),
                    pick('Standing calf raise', 'B', 'Calf, Achilles', '3 × 10', 'Sensible for runners.')
                ]
            }
        ]
    },
    soreness: {
        verdict: 'no',
        answer: 'Stretching, before or after, does not noticeably reduce sore muscles.',
        minimum: 'Nothing. Stretch only if it feels good.',
        best: 'Raise your training volume gradually. It prevents most of the worst soreness.',
        worth: ['Easing into new exercises', 'Light movement on sore days', '7–9 hours of sleep'],
        waste: [
            ['Stretching after training for soreness', 'The difference is too small to notice.'],
            ['Judging a session by soreness', 'Being sore does not mean you grew more.']
        ],
        groups: []
    },
    muscle: {
        verdict: 'no',
        answer: 'Ordinary stretching adds no muscle worth having. Lifting does, especially deep in the stretch.',
        minimum: 'Lift through the full range you can control.',
        best: 'Pause or go slowly where the muscle is longest. The Strength side ranks exercises this way.',
        worth: ['Full range lifting', 'Effort close to failure', 'Protein and sleep'],
        waste: [
            ['Stretching to grow', 'It takes over 15 minutes per muscle, 5 days a week, for a small effect.'],
            ['Long holds between heavy sets', 'They can cost you reps.']
        ],
        groups: []
    }
};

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
                lines: ['2 × 30 s']
            });
            const others = rankedIn(a).filter(s => !main.includes(s));
            const key = `stretch/routine/${session.name}/${muscle}`;
            return [row(key, a.name, main.map(shown), others.map(shown), view)];
        });
        return block(`stretch routine ${session.name}`, session.name, rows.join(''), view);
    });
    return `<p class="wp-note">Optional, for flexibility only. Matched to your routine, after training.</p><div class="wp-blocks">${days.join('')}</div>`;
}

const verdictMark = (verdict: Goal['verdict']): string => `<b class="wp-verdict is-${verdict}">${VERDICTS[verdict]}</b>`;

/** The goal's verdict, what to do and skip, then its tier lists. */
function forGoal(id: GoalId, view: View): string {
    const goal = GOALS[id];
    const groups = goal.groups.map(group => {
        const rows = [...new Set(group.picks.map(p => p.target))].map(target => {
            // Best first, so that the one shown is the top of its place
            const [main, ...others] = group.picks
                .filter(p => p.target === target)
                .sort((a, b) => points(b.tier) - points(a.tier))
                .map(p => ({
                    name: p.name,
                    tier: p.tier,
                    meters: `<span class="wp-meters">${meter(p.target, p.tier)}</span>`,
                    lines: [p.dose, p.why]
                }));
            return main ? row(`stretch/${id}/${group.title}/${target}`, target, [main], others, view) : '';
        });
        const note = group.note ? `<p class="wp-note">${group.note}</p>` : '';
        return block(`stretch ${id} ${group.title}`, group.title, note + rows.join(''), view);
    });
    return `<div class="wp-how">
            <p>${verdictMark(goal.verdict)} <strong>${goal.answer}</strong></p>
            <p><strong>Minimum:</strong> ${goal.minimum}</p>
            <p><strong>Best:</strong> ${goal.best}</p>
        </div>
        <div class="wp-split">
            <div class="wp-do"><h3>✓ Worth your time</h3><ul>${goal.worth.map(w => `<li>${w}</li>`).join('')}</ul></div>
            <div class="wp-dont"><h3>✕ Skip</h3><ul>${goal.waste.map(([what, why]) => `<li><strong>${what}.</strong> ${why}</li>`).join('')}</ul></div>
        </div>
        <div class="wp-blocks">${groups.join('')}</div>`;
}

/** Every goal with its verdict, to compare them and jump to one. */
const glance = (tab: StretchTab): string =>
    (Object.keys(GOALS) as GoalId[])
        .map(
            id =>
                `<button type="button" class="wp-goal${id === tab ? ' active' : ''}" data-wp="stretchtab:${id}">
                    <strong>${STRETCH_TABS[id]}</strong>${verdictMark(GOALS[id].verdict)}</button>`
        )
        .join('');

function tierList(open: Set<string>): string {
    return [...AREAS]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(a => {
            const list = rankedIn(a);
            const key = `stretch/${a.name}`;
            const entries = list.map(s => {
                const own = `${key}/${s.name}`;
                return `<details class="wp-exercise" data-key="${esc(own)}"${open.has(own) ? ' open' : ''}>
                    <summary>${tierMark(tierOf(a, s.name))}<strong>${esc(s.name)}</strong></summary>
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
    fact('How hard', 'A clear but easy pull. Breathe, don’t bounce.'),
    fact('Before lifting', 'Keep holds short.'),
    fact('Stop if', 'Sharp pain, numbness or joint pain. See a physio if it stays.')
].join('');

export function renderStretching(
    tab: StretchTab,
    sessions: Session[],
    open: Set<string>,
    folded: Set<string>,
    added: Set<string>
): string {
    const view: View = { open, folded, added };
    const chips = Object.entries(STRETCH_TABS)
        .map(
            ([id, label]) =>
                `<button type="button" class="preset-chip-btn${id === tab ? ' active' : ''}" data-wp="stretchtab:${id}" aria-pressed="${String(id === tab)}">${label}</button>`
        )
        .join('');
    return `<section class="card wp-card" aria-label="Your stretches">
            ${menu('stretch', chips)}
            ${tab === 'routine' ? fromRoutine(sessions, view) : forGoal(tab, view)}
        </section>
        <section class="card wp-card" aria-label="Is stretching worth it">
            <h2>Is stretching worth it?</h2>
            <p class="wp-note">Tap a goal to see what to do instead, or how.</p>
            <div class="wp-goals">${glance(tab)}</div>
        </section>
        <section class="card wp-card" aria-label="Stretch tier lists">
            <h2>Best stretches per muscle</h2>
            <p class="wp-note">S is best, C a fallback. Five dots is a full stretch. Ranked from anatomy.</p>
            <div>${tierList(open)}</div>
        </section>
        <section class="card wp-guide" aria-label="Stretching basics">${FACTS}</section>`;
}
