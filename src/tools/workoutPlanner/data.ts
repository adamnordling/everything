/**
 * Exercises ranked for muscle growth. Tiers weigh: load on the muscle when it is long, how close to failure you can
 * safely go, stability, how far the load can be increased, and direct research where it exists.
 */

export const EQUIPMENT = {
    pullup: 'Pull-up bar',
    bands: 'Resistance bands',
    dumbbell: 'Dumbbells',
    bench: 'Bench',
    barbell: 'Barbell and plates',
    rack: 'Squat rack',
    cable: 'Cables',
    machine: 'Machines'
} as const;

export type Equipment = keyof typeof EQUIPMENT;

export const PRESETS: { label: string; equipment: Equipment[] }[] = [
    { label: 'No equipment', equipment: [] },
    { label: 'Dumbbells only', equipment: ['dumbbell'] },
    { label: 'Home basics', equipment: ['dumbbell', 'bench', 'pullup', 'bands'] },
    { label: 'Barbell only', equipment: ['barbell'] },
    { label: 'Full gym', equipment: Object.keys(EQUIPMENT) as Equipment[] }
];

/** In the order they are trained within a session: big lifts first. */
export const MUSCLES = {
    quads: 'Quads',
    chest: 'Chest',
    lats: 'Lats (back width)',
    upperback: 'Upper back (thickness)',
    hamstrings: 'Hamstrings',
    glutes: 'Glutes',
    lowerback: 'Lower back',
    sidedelts: 'Side delts',
    reardelts: 'Rear delts',
    frontdelts: 'Front delts',
    triceps: 'Triceps',
    biceps: 'Biceps',
    traps: 'Upper traps',
    forearms: 'Forearms',
    calves: 'Calves',
    abs: 'Abs',
    obliques: 'Obliques',
    deepcore: 'Deep core (inner abs)'
} as const;

export type Muscle = keyof typeof MUSCLES;

/** What each muscle does, which is what the rankings follow from. */
export const ANATOMY: Record<Muscle, string> = {
    quads: 'Four heads that straighten the knee. Three start on the thigh bone; the rectus femoris also crosses the hip, so squats train it poorly and knee extensions fill the gap.',
    chest: 'Pectoralis major. It brings the upper arm across the body. The upper (clavicular) part also raises the arm, so inclines favour it.',
    lats: 'Latissimus dorsi pulls the upper arm down and back towards the hip. Vertical pulls and rows with the elbow close train it. Grip width matters little.',
    upperback:
        'Middle traps, rhomboids and teres major pull the shoulder blades together. Rows with the elbows 45–90° out, letting the blades spread at the bottom, train them.',
    hamstrings:
        'Three of the four parts cross both hip and knee. You need a hip hinge and a knee curl: neither covers it alone, and the short head of the biceps femoris only works in curls.',
    lowerback:
        'The muscles beside the spine (erector spinae). They hold the back straight and lift it from a bend. Hinges such as deadlifts already work them.',
    glutes: 'Gluteus maximus straightens the hip, hardest when the hip is deeply bent: deep squats, lunges and thrusts.',
    sidedelts:
        'Lift the arm out to the side. Pressing does little for them, and they give shoulders their width. No exercise trains all three delt parts hard at once: a press plus a lateral raise plus a reverse fly is the shortest full set.',
    reardelts: 'Pull the upper arm backwards with the elbow out. Rows help, but a little.',
    frontdelts: 'Raise the arm forward. All pressing trains them, so most people need no direct work.',
    triceps:
        'Three heads. The long head also crosses the shoulder, so it is stretched only with the arm overhead, and compound presses grow it poorly.',
    biceps: 'Biceps (two heads, crossing the shoulder) and brachialis underneath. Different curl angles bias the top or bottom of the arm.',
    traps: 'The upper fibres lift and rotate the shoulder blade. Deadlifts and lateral raises already give them work.',
    forearms: 'Wrist flexors, extensors and the brachioradialis. Heavy pulling covers much of it.',
    calves: 'The gastrocnemius crosses the knee, so it only works fully with a straight leg. The soleus underneath works either way.',
    abs: 'Rectus abdominis curls the ribs towards the pelvis. It grows from loaded curling, not from holding still.',
    obliques: 'Two layers on the sides of the trunk that rotate and side-bend it, and resist both.',
    deepcore:
        'Transverse abdominis, a corset-like layer under the other abs. It tightens the waist wall while you hold it; it is not a “six-pack” muscle.'
};

export const canDo = (exercise: Exercise, equipment: Equipment[]): boolean =>
    exercise.needs.every(item => equipment.includes(item));

/** S+ is kept for lifts that beat the alternative in a training study. */
export const TIERS = ['S+', 'S', 'A', 'B', 'C'] as const;

export interface Exercise {
    name: string;
    tier: (typeof TIERS)[number];
    /** All of these are needed; empty means nothing but your body and household things. */
    needs: Equipment[];
    /** Muscles that get a real but smaller share; each set counts as half a set for them. */
    also: Muscle[];
    why: string;
    how: string;
    /** Heavy multi-joint lift, trained with lower reps when the goal is strength. */
    compound: boolean;
}

const ex = (
    name: string,
    tier: Exercise['tier'],
    needs: Equipment[],
    also: Muscle[],
    why: string,
    how: string,
    compound = false
): Exercise => ({ name, tier, needs, also, why, how, compound });

const PRESS: Muscle[] = ['frontdelts', 'triceps'];
const SQUAT: Muscle[] = ['glutes'];

export const EXERCISES: Record<Muscle, Exercise[]> = {
    quads: [
        ex(
            'Hack squat or pendulum squat',
            'S',
            ['machine'],
            SQUAT,
            'Deep knee bend with your back supported, so the quads give out before balance or lower back.',
            'Sink as deep as your knees allow; do not lock out hard.',
            true
        ),
        ex(
            'Back squat',
            'S',
            ['barbell', 'rack'],
            SQUAT,
            'In a 9-week trial it grew quads and adductors clearly more than hip thrusts, and glutes just as much. It does little for the rectus femoris or hamstrings.',
            'Below parallel if you can, controlled down, safeties set.',
            true
        ),
        ex(
            'Bulgarian split squat',
            'S',
            ['dumbbell'],
            SQUAT,
            'One leg takes most of the load, so modest dumbbells stay hard for years, with little load on the spine.',
            'Rear foot on a bench or chair. Upright torso shifts it to quads, leaning forward to glutes.',
            true
        ),
        ex(
            'Sissy squat',
            'A',
            [],
            [],
            'Niche but potent: the hips stay straight while the knees bend deeply, which stretches the rectus femoris as squats cannot.',
            'Hold a doorframe, rise onto your toes, lean back as the knees travel forward. Build depth slowly.'
        ),
        ex(
            'Leg extension, leaning back',
            'S',
            ['machine'],
            [],
            'Isolates the knee and reaches the rectus femoris. Leaning back lengthens it more.',
            'Set the backrest back, pause at the top, lower slowly.'
        ),
        ex(
            'Barbell split squat',
            'A',
            ['barbell'],
            SQUAT,
            'Hard leg training without a rack, because the weight you need is light enough to lift into place.',
            'Long stance, back knee to the floor.',
            true
        ),
        ex(
            'Heel-elevated goblet squat',
            'B',
            ['dumbbell'],
            SQUAT,
            'Raised heels let the knees travel further. The limit is how heavy a dumbbell you can hold.',
            'Heels on plates, pause at the bottom.',
            true
        ),
        ex(
            'Reverse Nordic curl',
            'B',
            [],
            [],
            'A long-length quad exercise with no equipment, including the rectus femoris.',
            'Kneel, keep hips straight, lean back as far as you control.'
        ),
        ex(
            'Shrimp squat or pistol squat',
            'B',
            [],
            SQUAT,
            'The heaviest bodyweight squats. Balance can limit you before the muscle does.',
            'Hold something for balance until it is not the limit.',
            true
        )
    ],
    chest: [
        ex(
            'Incline dumbbell press, 30°',
            'S',
            ['dumbbell', 'bench'],
            PRESS,
            'Incline pressing grew the upper chest more than flat at the highest point measured (one study, 2020), with similar growth lower down. Dumbbells allow a deep stretch.',
            'About 30°, elbows 45–60° from your sides, all the way down.',
            true
        ),
        ex(
            'Barbell bench press',
            'S',
            ['barbell', 'bench', 'rack'],
            PRESS,
            'The best-studied press and the easiest to overload. Flat pressing favours the lower and middle chest.',
            'Touch the chest, keep shoulder blades back. Use safeties.',
            true
        ),
        ex(
            'Machine chest press',
            'A',
            ['machine'],
            PRESS,
            'No balancing, so the last reps can go to failure safely.',
            'Set the seat so handles are at mid chest, with a deep start.',
            true
        ),
        ex(
            'Deficit push-up with backpack',
            'A',
            [],
            PRESS,
            'Hands raised on blocks give more stretch than a floor press, and the shoulder blades move freely.',
            'Chest below hand level. Add weight past about 20 reps.',
            true
        ),
        ex(
            'Cable fly or pec deck',
            'A',
            ['cable'],
            [],
            'Trains the chest without the triceps being the weak link, loaded in the stretch.',
            'Slight elbow bend, big arc, pause stretched.'
        ),
        ex(
            'Dumbbell squeeze press on the floor',
            'B',
            ['dumbbell'],
            PRESS,
            'Works without a bench. The floor cuts off the stretch, which is the most valuable part.',
            'Press the dumbbells together hard throughout.',
            true
        ),
        ex(
            'Barbell floor press',
            'B',
            ['barbell'],
            PRESS,
            'No bench or rack, but a short range.',
            'Pause the elbows on the floor.',
            true
        ),
        ex(
            'Push-up',
            'B',
            [],
            PRESS,
            'Builds muscle like pressing as long as sets end near failure; soon too light.',
            'Body straight, full range.',
            true
        ),
        ex(
            'Neck press (guillotine)',
            'C',
            ['barbell', 'bench', 'rack'],
            PRESS,
            'A big pec stretch with the bar over your neck. Hard on the shoulders and dangerous if you fail.',
            'Light, slow, with safeties above your neck. Never alone without them.',
            true
        )
    ],
    lats: [
        ex(
            'Pull-up or chin-up',
            'S',
            ['pullup'],
            ['biceps', 'upperback'],
            'The arm goes from fully overhead to the ribs under your whole body weight. Grip width changes lat activity little, so use what feels best.',
            'Start from a dead hang, drive the elbows down.',
            true
        ),
        ex(
            'Lat pulldown',
            'S',
            ['machine'],
            ['biceps', 'upperback'],
            'The same pattern with exactly the load you want. EMG studies find similar lat activity across grip widths.',
            'Full stretch at the top, elbows to your sides.',
            true
        ),
        ex(
            'One-arm cable pulldown',
            'A',
            ['cable'],
            ['biceps'],
            'Niche favourite: the handle can follow the lat fibres from a full overhead stretch down to the hip.',
            'Kneel side on, pull the elbow to your back pocket.'
        ),
        ex(
            'One-arm dumbbell row to the hip',
            'A',
            ['dumbbell'],
            ['upperback', 'biceps'],
            'Pulling towards the hip with the elbow close biases the lats; the free hand lets you load it heavily.',
            'Let the weight travel forward and down, then row to the hip, not the chest.',
            true
        ),
        ex(
            'Barbell row, close underhand grip',
            'A',
            ['barbell'],
            ['upperback', 'biceps'],
            'Elbows close shift the work to the lats. Your lower back tires too.',
            'Torso near 45°, bar to the lower stomach.',
            true
        ),
        ex(
            'Cable or band straight-arm pulldown',
            'B',
            ['cable'],
            [],
            'Lats without the biceps limiting you; hard to load heavily.',
            'Arms nearly straight, sweep to the thighs.'
        ),
        ex(
            'Dumbbell pullover',
            'B',
            ['dumbbell'],
            ['chest'],
            'A big overhead stretch, but the load vanishes above the head, so it is shared with chest and triceps.',
            'Lie across a bench or on the floor, reach far back.'
        ),
        ex(
            'Band pulldown',
            'C',
            ['bands'],
            ['biceps'],
            'Band tension is lowest exactly where the lat is stretched.',
            'Anchor high, pause at the bottom.'
        ),
        ex(
            'Towel door row',
            'C',
            [],
            ['upperback', 'biceps'],
            'A last resort for back without equipment.',
            'Towel around a solid closed door that opens away from you; lean back.'
        ),
        ex(
            'Gironda sternum chin-up',
            'B',
            ['pullup'],
            ['upperback', 'biceps'],
            'Leaning back to touch the lower chest mixes a chin-up and a row. Fun and hard, but fewer reps and less load than a normal pull-up.',
            'Arch hard, pull the sternum to the bar.',
            true
        ),
        ex(
            'Sliding towel pulldown',
            'B',
            [],
            ['upperback', 'biceps'],
            'The best true lat exercise with no equipment: lying face down on a smooth floor, your arms go from overhead to your sides while dragging your body.',
            'Hands on towels far overhead, pull your chest forward to them.',
            true
        ),
        ex(
            'Bedsheet door row',
            'B',
            [],
            ['upperback', 'biceps'],
            'A home-made suspension trainer: a deeper lean and longer range than holding the door itself.',
            'Elbows close to the ribs for lats.',
            true
        ),
        ex(
            'Doorframe row, one arm',
            'C',
            [],
            ['upperback', 'biceps'],
            'One arm doubles the load, though the range is short.',
            'Grip the frame, lean back, row the hip to it.'
        )
    ],
    upperback: [
        ex(
            'Chest-supported dumbbell row',
            'S',
            ['dumbbell', 'bench'],
            ['lats', 'reardelts', 'biceps'],
            'The best overall back row: the bench removes cheating and lower-back fatigue, so every set is limited by the back.',
            'Chest on an incline bench, let the shoulder blades spread at the bottom, elbows about 45°.',
            true
        ),
        ex(
            'Seated cable or machine row',
            'S',
            ['cable'],
            ['lats', 'reardelts', 'biceps'],
            'Stable with a long reach forward, easy to progress.',
            'Reach fully, then pull to the lower chest.',
            true
        ),
        ex(
            'Barbell row, wide grip',
            'A',
            ['barbell'],
            ['lats', 'reardelts', 'biceps'],
            'The heaviest upper-back builder with free weights.',
            'Elbows out, bar to the lower chest, no body swing.',
            true
        ),
        ex(
            'Bent-over two-dumbbell row, elbows out',
            'A',
            ['dumbbell'],
            ['lats', 'reardelts', 'biceps'],
            'Works with dumbbells alone; your lower back holds the position.',
            'Hinge to near flat, pull wide, pause.',
            true
        ),
        ex(
            'Inverted row',
            'B',
            ['pullup'],
            ['lats', 'reardelts', 'biceps'],
            'Easy to scale by moving your feet. A very low bar or a solid table works.',
            'Body straight, chest to the bar.',
            true
        ),
        ex(
            'Inverted row under a sturdy table',
            'B',
            [],
            ['lats', 'biceps'],
            'The best pull with no equipment. Test that the table cannot tip.',
            'Grip the far edge, pull the chest up.',
            true
        ),
        ex(
            'Prone Y and T raise',
            'C',
            [],
            ['reardelts'],
            'Very light, but trains the blade muscles.',
            'Lie face down, raise straight arms, hold two seconds.'
        ),
        ex(
            'Meadows row',
            'A',
            ['barbell'],
            ['lats', 'reardelts', 'biceps'],
            'One-arm landmine row: a long free reach forward and heavy loading. Your lower back holds you up, so a chest-supported row beats it.',
            'One end of the bar in a corner, row the other with the elbow out.',
            true
        )
    ],
    hamstrings: [
        ex(
            'Seated leg curl',
            'S+',
            ['machine'],
            [],
            'Beat lying curls head to head: 14% against 9% hamstring growth in 12 weeks, because the bent hip keeps them long.',
            'Lean forward a little, full stretch at the top of each rep.'
        ),
        ex(
            'Barbell Romanian deadlift',
            'S',
            ['barbell'],
            ['glutes', 'lowerback', 'upperback', 'traps', 'forearms'],
            'The heaviest hamstring stretch there is. It trains the hip end, so pair it with a curl.',
            'Soft knees, push the hips back until the stretch stops you, bar against the legs.',
            true
        ),
        ex(
            'Dumbbell Romanian deadlift, B-stance',
            'A',
            ['dumbbell'],
            ['glutes', 'lowerback', 'forearms'],
            'Niche fix for light dumbbells: most weight on one leg, the other toe only for balance, which roughly doubles the challenge.',
            'Back foot just behind, hinge over the front leg.',
            true
        ),
        ex(
            'Lying leg curl',
            'A',
            ['machine'],
            [],
            'Grows the hamstrings, though less than seated in the same study.',
            'Hips pressed down, slow lowering.'
        ),
        ex(
            'Nordic curl',
            'A',
            [],
            [],
            'Very high tension with no equipment, with good research for preventing strains.',
            'Anchor your ankles, hips straight, lower as slowly as you can, push back up.'
        ),
        ex(
            'Dumbbell leg curl, lying',
            'B',
            ['dumbbell', 'bench'],
            [],
            'The knee curl dumbbells otherwise lack; awkward to load.',
            'Hold one dumbbell between your feet.'
        ),
        ex(
            'Band leg curl',
            'B',
            ['bands'],
            [],
            'Gives a knee curl; hardest where the muscle is short.',
            'Seated if you can, for a longer muscle.'
        ),
        ex(
            'Sliding towel leg curl',
            'B',
            [],
            ['glutes'],
            'Home knee curl; progress to one leg.',
            'Hips up, heels slide out slowly.'
        )
    ],
    lowerback: [
        ex(
            'Back extension, 45°',
            'S',
            ['machine'],
            ['glutes', 'hamstrings'],
            'Works the lower back through a full range and is easy to recover from.',
            'Pad below the hips, bend forward, come up until the body is straight.'
        ),
        ex(
            'Barbell deadlift',
            'A',
            ['barbell'],
            ['glutes', 'hamstrings', 'upperback', 'traps', 'forearms'],
            'Heavy work for the whole back of the body, but tiring to recover from.',
            'Bar over mid-foot, brace, push the floor away with a straight back.',
            true
        ),
        ex(
            'Good morning',
            'A',
            ['barbell', 'rack'],
            ['glutes', 'hamstrings'],
            'A hinge with the bar on your back, which loads the lower back with less weight.',
            'Soft knees, push the hips back with a straight back, then stand.',
            true
        ),
        ex(
            'Superman',
            'B',
            [],
            ['glutes'],
            'Needs nothing but floor.',
            'Lift arms and legs, hold briefly, lower slowly.'
        ),
        ex(
            'Bird dog',
            'C',
            [],
            ['glutes'],
            'Gentle, and teaches a still spine.',
            'On all fours, reach out opposite arm and leg.'
        )
    ],
    glutes: [
        ex(
            'Barbell hip thrust',
            'S',
            ['barbell', 'bench'],
            [],
            'Grew glutes as much as squats in a 9-week trial, with less fatigue; squats added more quads and adductors.',
            'Shoulders on the bench, chin down, pause at the top.'
        ),
        ex(
            'Deficit reverse lunge',
            'S',
            ['dumbbell'],
            ['quads'],
            'Standing on a step bends the hip deeper, which is where the glute is stretched.',
            'Step back and down, lean forward slightly.',
            true
        ),
        ex(
            '45° back extension, rounded upper back',
            'A',
            ['machine'],
            ['hamstrings'],
            'Cheap to recover from and easy to load with a plate.',
            'Pad below the hips, round the upper back, squeeze the glutes.'
        ),
        ex(
            'Cable kickback',
            'B',
            ['cable'],
            [],
            'Extra volume with no load on the back.',
            'Lean on the frame, kick back and slightly out.'
        ),
        ex(
            'Single-leg hip thrust',
            'B',
            [],
            ['hamstrings'],
            'The best thrust without weights.',
            'Shoulders on a sofa, pause at the top.'
        ),
        ex(
            'High step-up',
            'B',
            [],
            ['quads'],
            'A high step loads the glutes well if the back leg does not push.',
            'Lower slowly.',
            true
        )
    ],
    sidedelts: [
        ex(
            'Cable lateral raise',
            'S',
            ['cable'],
            ['traps'],
            'Loads the bottom of the movement. A 2025 study found it grew the side delt the same as dumbbells, so choose by comfort.',
            'Cable from hip height, raise out and slightly forward.'
        ),
        ex(
            'Dumbbell lateral raise',
            'S',
            ['dumbbell'],
            ['traps'],
            'Equal to the cable version in a 2025 8-week study. Simple, and drop sets are easy.',
            'Lead with the elbows to shoulder height, slow down.'
        ),
        ex(
            'Lu raise',
            'A',
            ['dumbbell'],
            ['traps', 'frontdelts'],
            'From the lifter Lü Xiaojun: a raise carried all the way overhead. Longer range and more upper traps, but no study shows it grows the side delt more.',
            'Light weights, thumbs up past shoulder height, stop if it pinches.'
        ),
        ex(
            'Side-lying or incline lateral raise',
            'A',
            ['dumbbell'],
            [],
            'Niche: lying on your side makes the dumbbell heaviest when the side delt is long.',
            'One arm at a time, from in front of the hip to 45–60°.'
        ),
        ex(
            'Lean-away lateral raise',
            'A',
            ['dumbbell'],
            ['traps'],
            'Leaning from a doorframe moves the hard part lower in the range.',
            'Hold the frame, lean out, raise with the free arm.'
        ),
        ex(
            'Machine lateral raise',
            'A',
            ['machine'],
            [],
            'Even resistance and no swinging.',
            'Line the pivot up with your shoulder.'
        ),
        ex(
            'Band lateral raise',
            'B',
            ['bands'],
            [],
            'Joint friendly; hardest only at the top.',
            'Stand on the band, partial reps at the end are fine.'
        ),
        ex('Backpack or bottle lateral raise', 'C', [], [], 'Light, so take each set to failure.', 'Slow reps.'),
        ex(
            'Cable Y-raise',
            'A',
            ['cable'],
            ['reardelts', 'traps'],
            'A long, comfortable path across the body that works side and rear delts together.',
            'Low cables crossed, raise into a Y.'
        )
    ],
    reardelts: [
        ex(
            'Reverse pec deck',
            'S',
            ['machine'],
            ['upperback'],
            'Pure horizontal pulling with no momentum.',
            'Arms nearly straight, sweep wide, not just the blades.'
        ),
        ex(
            'Cross-body cable reverse fly',
            'S',
            ['cable'],
            ['upperback'],
            'Crossing the arms starts the rear delt fully long.',
            'Cables at shoulder height, left hand takes the right cable.'
        ),
        ex(
            'Powell raise',
            'A',
            ['dumbbell', 'bench'],
            [],
            'Niche powerlifter raise: lying on your side gives load from a long position through a big arc.',
            'Side on a flat bench, raise a light dumbbell from in front of you to straight up.'
        ),
        ex(
            'Incline reverse dumbbell fly',
            'A',
            ['dumbbell', 'bench'],
            ['upperback'],
            'Chest support stops the swinging that ruins bent-over flies.',
            'Raise wide with soft elbows.'
        ),
        ex(
            'Bent-over reverse fly',
            'B',
            ['dumbbell'],
            ['upperback'],
            'Works, but easy to turn into a swing.',
            'Head still, light weight.'
        ),
        ex(
            'Band pull-apart',
            'B',
            ['bands'],
            ['upperback'],
            'Easy anywhere for high reps.',
            'Arms straight, pause at the chest.'
        ),
        ex(
            'Wide barbell row to the neck',
            'B',
            ['barbell'],
            ['upperback'],
            'Elbows high and wide moves work to the rear delts.',
            'Lighter than a normal row.',
            true
        )
    ],
    frontdelts: [
        ex(
            'Seated dumbbell shoulder press',
            'S',
            ['dumbbell'],
            ['triceps', 'sidedelts'],
            'Deep range and some side delt. Only needed if you press little for chest.',
            'Lower to ear level or below.',
            true
        ),
        ex(
            'Standing overhead press',
            'A',
            ['barbell'],
            ['triceps'],
            'The strength standard for shoulders.',
            'Squeeze the glutes, bar straight up past the face.',
            true
        ),
        ex(
            'Pike or handstand push-up',
            'A',
            [],
            ['triceps'],
            'A heavy press with body weight.',
            'Raise your feet to add load.',
            true
        )
    ],
    triceps: [
        ex(
            'Overhead cable extension',
            'S+',
            ['cable'],
            [],
            'Head to head against arms-by-sides: long head about +29% against +20%, and the other two heads grew more too, despite lighter loads. All three heads win.',
            'Elbows by your ears, deep stretch behind the head.'
        ),
        ex(
            'Overhead dumbbell extension',
            'S',
            ['dumbbell'],
            [],
            'The same overhead position the cable study tested, with one dumbbell.',
            'Both hands under one plate, lower fully.'
        ),
        ex(
            'Incline skull crusher, behind the head',
            'A',
            ['dumbbell', 'bench'],
            [],
            'Arms angled overhead keep the long head stretched and spare the elbows.',
            'Upper arms tilted back, lower past the head.'
        ),
        ex(
            'Barbell skull crusher',
            'A',
            ['barbell'],
            [],
            'Long stretch with more load.',
            'Lower behind the head, not to the forehead.'
        ),
        ex(
            'JM press',
            'A',
            ['barbell', 'bench', 'rack'],
            ['chest'],
            'Niche powerlifter lift, between a close-grip press and a skull crusher: very heavy triceps work.',
            'Lower the bar towards your neck with elbows forward.',
            true
        ),
        ex(
            'Cable pushdown',
            'A',
            ['cable'],
            [],
            'Grows all three heads, less than overhead. Easy on the elbows.',
            'Elbows still, full lockout.'
        ),
        ex(
            'Close-grip bench press',
            'B',
            ['barbell', 'bench', 'rack'],
            ['chest', 'frontdelts'],
            'Good for the two short heads; presses barely stretch the long head.',
            'Hands shoulder width, elbows close.',
            true
        ),
        ex(
            'Bodyweight skull crusher',
            'B',
            [],
            [],
            'Niche: hands on a table edge, bend the elbows so your head goes below it. A long stretch with no gear.',
            'Walk the feet back to make it harder.'
        ),
        ex(
            'Diamond push-up',
            'B',
            [],
            ['chest'],
            'Solid near failure; little long head.',
            'Hands together under the chest.',
            true
        )
    ],
    biceps: [
        ex(
            'Preacher curl',
            'S',
            ['machine'],
            ['forearms'],
            'Hard at the bottom, where the arm is stretched. Grew the lower part of the elbow flexors more than incline curls.',
            'Full stretch, no bouncing at the bottom.'
        ),
        ex(
            'Incline dumbbell curl',
            'S',
            ['dumbbell', 'bench'],
            ['forearms'],
            'Arm behind the body stretches the biceps at the shoulder. Grew the upper part more than preacher curls, so the two complement each other.',
            'Bench at 45–60°, elbows stay back.'
        ),
        ex(
            'Bayesian cable curl',
            'S',
            ['cable'],
            ['forearms'],
            'Niche: facing away from a low cable gives the incline stretch with tension all the way.',
            'Step forward, arm behind you, curl without moving the elbow.'
        ),
        ex(
            'Spider or chest-supported curl',
            'A',
            ['dumbbell', 'bench'],
            [],
            'A preacher substitute that stops all swinging; hardest at the top.',
            'Chest on an incline bench, arms hanging.'
        ),
        ex(
            'One-arm dumbbell preacher curl over a bench or chair',
            'A',
            ['dumbbell'],
            ['forearms'],
            'Preacher benefit with one dumbbell and furniture.',
            'Upper arm on the slope, lower slowly.'
        ),
        ex('Barbell curl', 'A', ['barbell'], ['forearms'], 'The easiest curl to add weight to.', 'Hips still.'),
        ex(
            'Chin-up',
            'A',
            ['pullup'],
            ['lats'],
            'Heavy biceps work that also builds the back.',
            'Underhand, shoulder width, full hang.',
            true
        ),
        ex('Band curl', 'B', ['bands'], [], 'Fine for high reps.', 'Elbows slightly behind you.'),
        ex('Backpack curl', 'C', [], ['forearms'], 'Limited weight; slow lowering helps.', 'One arm at a time.'),
        ex(
            'Drag curl',
            'B',
            ['barbell'],
            ['reardelts'],
            'Elbows travel back so the front delts cannot help. Short stretch, so use it as a second curl.',
            'Keep the bar touching your body.'
        )
    ],
    traps: [
        ex(
            'Dumbbell shrug, leaning forward',
            'S',
            ['dumbbell'],
            ['forearms'],
            'A slight lean lines the pull up with the upper trap fibres and allows a full drop.',
            'Shrug up and back, pause, lower fully.'
        ),
        ex('Barbell shrug', 'A', ['barbell'], ['forearms'], 'Heaviest option.', 'No rolling.'),
        ex('Cable or machine shrug', 'A', ['cable'], [], 'Smooth and stable.', 'Let the shoulders sink first.'),
        ex(
            'Pike shrug',
            'B',
            [],
            [],
            'Shrugging in a pike or handstand position.',
            'Arms straight, push the floor away.'
        )
    ],
    forearms: [
        ex(
            'Dumbbell wrist curl and reverse wrist curl',
            'S',
            ['dumbbell'],
            [],
            'The direct way to grow both sides of the forearm.',
            'Forearm on your thigh, full range.'
        ),
        ex(
            'Zottman curl',
            'A',
            ['dumbbell'],
            ['biceps'],
            'Niche: curl palm up, lower palm down, covering biceps and top of the forearm.',
            'Turn at the top.'
        ),
        ex(
            'Reverse barbell curl',
            'A',
            ['barbell'],
            ['biceps'],
            'Targets the brachioradialis.',
            'Overhand, wrists straight.'
        ),
        ex('Dead hang', 'B', ['pullup'], [], 'Builds grip endurance more than size.', 'Hang as long as you can.')
    ],
    calves: [
        ex(
            'Standing calf raise',
            'S+',
            ['machine'],
            [],
            'Against seated raises the gastrocnemius grew 9–12% compared with about 1–2% in 12 weeks.',
            'Knees straight, two-second pause in the deep stretch.'
        ),
        ex(
            'Single-leg calf raise on a step, holding weight',
            'S',
            [],
            [],
            'Same straight-knee stretch the study favoured; one leg makes body weight heavy enough to start.',
            'Heel well below the step, hold a dumbbell or backpack.'
        ),
        ex(
            'Barbell calf raise on a plate',
            'A',
            ['barbell', 'rack'],
            [],
            'Heavy and straight-legged.',
            'Balls of the feet on the plate.'
        ),
        ex(
            'Seated calf raise',
            'C',
            ['machine'],
            [],
            'The bent knee leaves out the gastrocnemius; only the soleus grew comparably.',
            'Use only as an extra.'
        )
    ],
    abs: [
        ex(
            'Cable crunch',
            'S',
            ['cable'],
            [],
            'Loaded curling you can progress for years.',
            'Curl ribs to hips; hips stay still.'
        ),
        ex(
            'Hanging leg raise',
            'A',
            ['pullup'],
            ['forearms'],
            'Lifting your legs is mostly the hip flexors. The abs only work hard when you curl the pelvis up towards your ribs; if your legs just swing up from the hips, it is a hip exercise. Grip and swinging often end the set early, which is why it is not S.',
            'Knees bent, start with the pelvis, and lift until your lower back rounds.'
        ),
        ex(
            'Weighted decline or floor crunch',
            'A',
            ['dumbbell'],
            [],
            'Simple loaded curling. Over a rolled towel adds stretch.',
            'Weight on the chest or behind the head.'
        ),
        ex(
            'Ab wheel or barbell rollout',
            'A',
            ['barbell'],
            ['lats', 'obliques', 'deepcore'],
            'Heavy stretch under load for the whole front.',
            'Tuck the pelvis, roll only as far as you can hold it.'
        ),
        ex('Reverse crunch', 'B', [], [], 'Easy to learn; slow the way down.', 'Lift the hips off the floor.'),
        ex('Plank', 'C', [], [], 'Teaches bracing; holding still builds little muscle.', 'Squeeze everything.'),
        ex(
            'Hollow body hold',
            'B',
            [],
            [],
            'The gymnast’s hold: much harder than a plank and teaches the ribs-down position. Being a hold, it builds less size than loaded curling.',
            'Lower back pressed down, arms and legs just off the floor.'
        ),
        ex(
            'Frog sit-up',
            'B',
            [],
            [],
            'An old-school sit-up with soles together, which reduces help from the hip flexors.',
            'Curl up one segment at a time.'
        )
    ],
    obliques: [
        ex(
            'Cable woodchop',
            'S',
            ['cable'],
            ['abs'],
            'Loaded rotation through a full range, easy to progress.',
            'Pull high to low across the body.'
        ),
        ex(
            'Hanging oblique knee raise',
            'A',
            ['pullup'],
            ['abs'],
            'Heavy side bending of the pelvis with body weight.',
            'Knees to one side, curl up.'
        ),
        ex(
            'Decline oblique crunch',
            'A',
            ['bench'],
            ['abs'],
            'Curl and twist, easy to load with a plate.',
            'Elbow towards the opposite knee.'
        ),
        ex(
            'Dumbbell side bend',
            'B',
            ['dumbbell'],
            [],
            'Simple loading. Some lifters avoid it, believing thicker obliques widen the waist; that effect is small and unproven.',
            'Slow, no hip swing.'
        ),
        ex(
            'Pallof press',
            'B',
            ['bands'],
            ['deepcore'],
            'Resisting rotation; good for control, modest for size.',
            'Band at chest height, press straight out.'
        ),
        ex('Side plank', 'B', [], ['deepcore'], 'The best no-equipment start.', 'Straight line from head to heels.')
    ],
    deepcore: [
        ex(
            'Stomach vacuum',
            'A',
            [],
            [],
            'Trains the transverse abdominis, the muscle that draws the belly in. Studies show it activates it well; none show it shrinks your waist or burns fat.',
            'Exhale fully, pull the navel in and up, hold.'
        ),
        ex(
            'Dead bug',
            'B',
            [],
            ['abs'],
            'Bracing while the limbs move, which is what the deep core is for.',
            'Opposite arm and leg reach out.'
        )
    ]
};
