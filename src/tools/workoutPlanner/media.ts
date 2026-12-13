/** Photos from yuhonas/free-exercise-db (start and end position), and a coaching tip for every exercise. */

const BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';

/** Folder names in the photo library. Exercises without a close match only get the video link. */
const PHOTOS: Record<string, string> = {
    'Hack squat or pendulum squat': 'Hack_Squat',
    'Back squat': 'Barbell_Full_Squat',
    'Bulgarian split squat': 'Split_Squat_with_Dumbbells',
    'Sissy squat': 'Weighted_Sissy_Squat',
    'Leg extension, leaning back': 'Leg_Extensions',
    'Barbell split squat': 'Split_Squats',
    'Heel-elevated goblet squat': 'Goblet_Squat',
    'Incline dumbbell press, 30°': 'Incline_Dumbbell_Press',
    'Barbell bench press': 'Barbell_Bench_Press_-_Medium_Grip',
    'Machine chest press': 'Leverage_Chest_Press',
    'Deficit push-up with backpack': 'Pushups',
    'Cable fly or pec deck': 'Cable_Crossover',
    'Dumbbell squeeze press on the floor': 'Dumbbell_Floor_Press',
    'Barbell floor press': 'Floor_Press',
    'Push-up': 'Pushups',
    'Neck press (guillotine)': 'Barbell_Guillotine_Bench_Press',
    'Pull-up or chin-up': 'Pullups',
    'Gironda sternum chin-up': 'Gironda_Sternum_Chins',
    'Lat pulldown': 'Wide-Grip_Lat_Pulldown',
    'One-arm cable pulldown': 'One_Arm_Lat_Pulldown',
    'One-arm dumbbell row to the hip': 'One-Arm_Dumbbell_Row',
    'Barbell row, close underhand grip': 'Reverse_Grip_Bent-Over_Rows',
    'Cable or band straight-arm pulldown': 'Straight-Arm_Pulldown',
    'Dumbbell pullover': 'Straight-Arm_Dumbbell_Pullover',
    'Chest-supported dumbbell row': 'Dumbbell_Incline_Row',
    'Seated cable or machine row': 'Seated_Cable_Rows',
    'Meadows row': 'Bent_Over_One-Arm_Long_Bar_Row',
    'Barbell row, wide grip': 'Bent_Over_Barbell_Row',
    'Bent-over two-dumbbell row, elbows out': 'Bent_Over_Two-Dumbbell_Row',
    'Inverted row': 'Inverted_Row',
    'Inverted row under a sturdy table': 'Inverted_Row',
    'Seated leg curl': 'Seated_Leg_Curl',
    'Barbell Romanian deadlift': 'Romanian_Deadlift',
    'Dumbbell Romanian deadlift, B-stance': 'Stiff-Legged_Dumbbell_Deadlift',
    'Lying leg curl': 'Lying_Leg_Curls',
    'Nordic curl': 'Natural_Glute_Ham_Raise',
    'Band leg curl': 'Seated_Band_Hamstring_Curl',
    'Sliding towel leg curl': 'Platform_Hamstring_Slides',
    'Barbell hip thrust': 'Barbell_Hip_Thrust',
    'Deficit reverse lunge': 'Dumbbell_Rear_Lunge',
    '45° back extension, rounded upper back': 'Hyperextensions_Back_Extensions',
    'Cable kickback': 'One-Legged_Cable_Kickback',
    'Single-leg hip thrust': 'Single_Leg_Glute_Bridge',
    'High step-up': 'Dumbbell_Step_Ups',
    'Cable lateral raise': 'Cable_Seated_Lateral_Raise',
    'Dumbbell lateral raise': 'Side_Lateral_Raise',
    'Side-lying or incline lateral raise': 'One-Arm_Incline_Lateral_Raise',
    'Lean-away lateral raise': 'One-Arm_Side_Laterals',
    'Band lateral raise': 'Lateral_Raise_-_With_Bands',
    'Reverse pec deck': 'Reverse_Machine_Flyes',
    'Cross-body cable reverse fly': 'Cable_Rear_Delt_Fly',
    'Powell raise': 'Lying_One-Arm_Lateral_Raise',
    'Incline reverse dumbbell fly': 'Reverse_Flyes',
    'Bent-over reverse fly': 'Seated_Bent-Over_Rear_Delt_Raise',
    'Band pull-apart': 'Band_Pull_Apart',
    'Wide barbell row to the neck': 'Barbell_Rear_Delt_Row',
    'Seated dumbbell shoulder press': 'Seated_Dumbbell_Press',
    'Standing overhead press': 'Standing_Military_Press',
    'Pike or handstand push-up': 'Handstand_Push-Ups',
    'Overhead cable extension': 'Cable_Rope_Overhead_Triceps_Extension',
    'Overhead dumbbell extension': 'Standing_Dumbbell_Triceps_Extension',
    'Barbell skull crusher': 'Lying_Close-Grip_Barbell_Triceps_Extension_Behind_The_Head',
    'JM press': 'JM_Press',
    'Cable pushdown': 'Triceps_Pushdown',
    'Close-grip bench press': 'Close-Grip_Barbell_Bench_Press',
    'Diamond push-up': 'Push-Ups_-_Close_Triceps_Position',
    'Preacher curl': 'Preacher_Curl',
    'Back extension, 45°': 'Hyperextensions_Back_Extensions',
    'Barbell deadlift': 'Barbell_Deadlift',
    'Good morning': 'Good_Morning',
    Superman: 'Superman',
    'Incline dumbbell curl': 'Incline_Dumbbell_Curl',
    'Spider or chest-supported curl': 'Spider_Curl',
    'One-arm dumbbell preacher curl over a bench or chair': 'One_Arm_Dumbbell_Preacher_Curl',
    'Barbell curl': 'Barbell_Curl',
    'Drag curl': 'Drag_Curl',
    'Chin-up': 'Chin-Up',
    'Dumbbell shrug, leaning forward': 'Dumbbell_Shrug',
    'Barbell shrug': 'Barbell_Shrug',
    'Cable or machine shrug': 'Cable_Shrugs',
    'Dumbbell wrist curl and reverse wrist curl': 'Seated_Dumbbell_Palms-Up_Wrist_Curl',
    'Zottman curl': 'Zottman_Curl',
    'Reverse barbell curl': 'Reverse_Barbell_Curl',
    'Dead hang': 'One_Handed_Hang',
    'Standing calf raise': 'Standing_Calf_Raises',
    'Single-leg calf raise on a step, holding weight': 'Standing_Dumbbell_Calf_Raise',
    'Barbell calf raise on a plate': 'Standing_Barbell_Calf_Raise',
    'Seated calf raise': 'Seated_Calf_Raise',
    'Cable crunch': 'Cable_Crunch',
    'Hanging leg raise': 'Hanging_Leg_Raise',
    'Weighted decline or floor crunch': 'Weighted_Crunches',
    'Ab wheel or barbell rollout': 'Barbell_Ab_Rollout_-_On_Knees',
    'Reverse crunch': 'Reverse_Crunch',
    Plank: 'Plank',
    'Cable woodchop': 'Standing_Cable_Wood_Chop',
    'Decline oblique crunch': 'Decline_Oblique_Crunch',
    'Dumbbell side bend': 'Dumbbell_Side_Bend',
    'Side plank': 'Side_Bridge',
    'Pallof press': 'Pallof_Press',
    'Stomach vacuum': 'Stomach_Vacuum',
    'Dead bug': 'Dead_Bug',
    'Kneeling hip flexor stretch': 'Kneeling_Hip_Flexor',
    'Quad stretch on all fours': 'All_Fours_Quad_Stretch',
    'Side-lying quad stretch': 'On_Your_Side_Quad_Stretch',
    'Standing hamstring and calf stretch': 'Standing_Hamstring_and_Calf_Stretch',
    'Lying hamstring stretch': 'Lying_Hamstring',
    'Seated hamstring stretch': 'Seated_Floor_Hamstring_Stretch',
    'Straddle stretch': 'The_Straddle',
    'Butterfly stretch': 'Butterfly',
    'Wall calf stretch': 'Calf_Stretch_Hands_Against_Wall',
    'Soleus stretch': 'Standing_Soleus_And_Achilles_Stretch',
    'Ankle-on-knee glute stretch': 'Ankle_On_The_Knee',
    'Knee across the body': 'Knee_Across_The_Body',
    'Child’s pose': 'Childs_Pose',
    'Cat stretch': 'Cat_Stretch',
    'Overhead lat stretch': 'Overhead_Lat',
    'Chest and shoulder stretch': 'Chest_And_Front_Of_Shoulder_Stretch',
    'Cross-body shoulder stretch': 'Shoulder_Stretch',
    'Overhead triceps stretch': 'Overhead_Triceps',
    'Upper back stretch': 'Upper_Back_Stretch',
    'Side neck stretch': 'Side_Neck_Stretch',
    'Forearm stretch': 'Kneeling_Forearm_Stretch',
    'World’s greatest stretch': 'Worlds_Greatest_Stretch',
    Inchworm: 'Inchworm',
    'Standing biceps stretch': 'Standing_Biceps_Stretch',
    'Hands-behind-head chest stretch': 'Behind_Head_Chest_Stretch',
    'Standing side bend stretch': 'Standing_Lateral_Stretch',
    'Arm circles': 'Arm_Circles',
    'Front leg swings': 'Front_Leg_Raises',
    'Side leg swings': 'Side_Leg_Raises'
};

const CACHE = 'everything-workout-photos-v1';
/** Photos already held in memory, by their address. */
const held = new Map<string, string>();
let loading: Promise<void> | undefined;

const addresses = (id: string): string[] => [`${BASE}/${id}/0.jpg`, `${BASE}/${id}/1.jpg`];

export const photosOf = (name: string): string[] => {
    const id = PHOTOS[name];
    return id ? addresses(id).map(url => held.get(url) ?? url) : [];
};

/** The two positions of an exercise, one on top of the other; the style sheet flips between them. */
export const photos = (name: string): string => {
    const found = photosOf(name);
    return found.length
        ? `<div class="wp-photos">${found.map(src => `<img src="${src}" alt="" loading="lazy" width="240" height="160" />`).join('')}</div>`
        : '';
};

export const tierMark = (tier: string): string =>
    `<b class="wp-tier is-${tier.replace('+', 'plus').toLowerCase()}">${tier}</b>`;

/** Ratings as dots out of five. */
const DOTS: Record<string, number> = { 'S+': 5, S: 5, A: 4, B: 3, C: 2 };

export function meter(name: string, letter: string): string {
    const dots = DOTS[letter] ?? 0;
    return `<span class="wp-meter is-${letter.replace('+', 'plus').toLowerCase()}" role="img" aria-label="${name}: ${String(dots)} of 5"><span>${name}</span><b>${'●'.repeat(dots)}</b><i>${'●'.repeat(5 - dots)}</i></span>`;
}

async function keep(store: Cache | undefined, url: string): Promise<void> {
    let answer = await store?.match(url);
    if (!answer) {
        answer = await fetch(url);
        if (!answer.ok) return;
        await store?.put(url, answer.clone()).catch(() => undefined);
    }
    held.set(url, URL.createObjectURL(await answer.blob()));
}

async function loadAll(): Promise<void> {
    // No storage, as in some private windows: the photos are then only held for this visit
    const store = await caches.open(CACHE).catch(() => undefined);
    const queue = [...new Set(Object.values(PHOTOS).flatMap(addresses))];
    // A few at a time, so the ones on screen are not left waiting behind the rest
    const worker = async (): Promise<void> => {
        for (let url = queue.shift(); url; url = queue.shift()) {
            await keep(store, url).catch(() => undefined);
        }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
}

/** Fetches every photo once and keeps it, so later visits show them at once. Not done when saving data. */
export function preloadPhotos(): void {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (!connection?.saveData) loading ??= loadAll();
}

export const videoOf = (name: string): string =>
    `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} proper form`)}`;

export const TIPS: Record<string, string> = {
    'Back extension, 45°': 'Do not arch past straight at the top.',
    'Barbell deadlift': 'Stop the set when your back starts to round.',
    'Good morning': 'Start light and add weight slowly.',
    Superman: 'Look at the floor to keep the neck relaxed.',
    'Bird dog': 'Keep the hips level, as if balancing a glass.',
    'Hack squat or pendulum squat':
        'Feet low on the platform for more quad, high for more glute. Keep the whole foot down.',
    'Back squat':
        'Squat shoes or 1–2 cm plates under your heels let the knees travel forward and keep you upright. Brace as if about to be punched.',
    'Bulgarian split squat': 'Do the weaker leg first. Hold one rail or wall lightly so balance is never the limit.',
    'Sissy squat': 'Think “knees to the floor, hips forward”. A heel wedge makes it far more comfortable.',
    'Leg extension, leaning back': 'Hold the handles and pull yourself into the seat so your hips cannot lift.',
    'Barbell split squat': 'Front heel on a small plate if the ankle is stiff. Set the stance once and do not move.',
    'Heel-elevated goblet squat': 'Elbows push the knees out at the bottom; sit between your heels.',
    'Shrimp squat or pistol squat': 'Reach your arms forward as a counterweight and start to a box.',
    'Incline dumbbell press, 30°': 'Think of bringing your upper arms together, not of pushing the weights up.',
    'Barbell bench press': '“Bend the bar” to set the shoulders, feet planted, wrists stacked over elbows.',
    'Machine chest press': 'At failure, add a few half reps from the bottom.',
    'Deficit push-up with backpack': 'Screw your hands into the floor and keep the ribs down.',
    'Cable fly or pec deck': 'Picture hugging a barrel; lead with the elbows.',
    'Dumbbell squeeze press on the floor': 'Three seconds down, then crush the weights together before pressing.',
    'Barbell floor press': 'Stop the triceps gently on the floor; do not bounce.',
    'Push-up': 'Elevate your feet to make it harder before adding reps past 25.',
    'Neck press (guillotine)': 'Use half your bench weight and safeties. Skip it if your shoulders complain.',
    'Pull-up or chin-up': '“Elbows to your back pockets.” Too hard: jump up and lower for five seconds.',
    'Gironda sternum chin-up': 'Lean back and aim your lower chest at the bar. Start with negatives.',
    'Lat pulldown': 'Hook the thumbs over the bar and think of pulling with the elbows. Straps help.',
    'One-arm cable pulldown': 'Let the shoulder rise fully at the top, then pull it down first.',
    'One-arm dumbbell row to the hip': 'Draw an arc back to the hip, like starting a lawnmower slowly.',
    'Barbell row, close underhand grip': 'Keep the bar dragging up your thighs.',
    'Cable or band straight-arm pulldown': 'Lean forward a little and keep the chest tall.',
    'Dumbbell pullover': 'Stop where the ribs start to flare.',
    'Band pulldown': 'Kneel, and hold the bottom for two seconds.',
    'Sliding towel pulldown': 'Keep the elbows heavy on the floor and drag your chest past your hands.',
    'Bedsheet door row': 'Knot the sheet thickly, close the door on it and test with your weight before leaning.',
    'Doorframe row, one arm': 'Put your feet close to the frame: the steeper you lean, the harder it gets.',
    'Towel door row': 'Walk your feet forward to add load, pause at the chest.',
    'Chest-supported dumbbell row': 'Start each rep by letting the blades spread, then squeeze them. Use straps.',
    'Seated cable or machine row': 'Chest still and proud; no rocking.',
    'Meadows row': 'Stand side on in a staggered stance, overhand on the fat end, straps on.',
    'Barbell row, wide grip': 'Overload the lowering part and keep the neck neutral.',
    'Bent-over two-dumbbell row, elbows out': 'Rest your forehead on a high bench to stop cheating.',
    'Inverted row': 'Squeeze your glutes; pause with the chest touching.',
    'Inverted row under a sturdy table': 'Bend your knees to make it easier, straighten to make it harder.',
    'Prone Y and T raise': 'Thumbs to the ceiling.',
    'Seated leg curl': 'Lock the thigh pad tight and point your toes up.',
    'Barbell Romanian deadlift': 'Flat shoes or socks. Imagine closing a car door with your backside.',
    'Dumbbell Romanian deadlift, B-stance': 'About 80% of the weight stays in the front heel.',
    'Lying leg curl': 'Press your hips into the pad to stop them lifting.',
    'Nordic curl': 'Knees on a pillow; catch yourself with your hands and push back up.',
    'Dumbbell leg curl, lying': 'Cross your ankles under the dumbbell head.',
    'Band leg curl': 'Anchor low and keep the hips from shifting.',
    'Sliding towel leg curl': 'Do the lowering with one leg, return with two.',
    'Barbell hip thrust': 'Pad the bar, shins vertical at the top, ribs down.',
    'Deficit reverse lunge': 'Hold dumbbells on the working side if balance is hard.',
    '45° back extension, rounded upper back': 'Turn your toes out slightly.',
    'Cable kickback': 'Kick on a diagonal, out and back.',
    'Single-leg hip thrust': 'Hug the other knee to stop the lower back arching.',
    'High step-up': 'Tap the back toe only; all the drive is from the top leg.',
    'Reverse Nordic curl': 'Squeeze your glutes so the hips stay straight; use a cushion under the knees.',
    'Cable lateral raise': 'Run the cable behind your back and think “reach to the walls”.',
    'Dumbbell lateral raise': 'Lean a little forward, pinkies slightly up is optional. Do not shrug to start the rep.',
    'Lu raise': 'Use a third of your lateral raise weight.',
    'Side-lying or incline lateral raise': 'Stop before the weight points straight up, where tension disappears.',
    'Lean-away lateral raise': 'Feet close to the frame for more lean.',
    'Machine lateral raise': 'Push with the elbows, hands relaxed.',
    'Band lateral raise': 'Double the band to make it heavier.',
    'Backpack or bottle lateral raise': 'Fill bottles with sand for more weight.',
    'Cable Y-raise': 'Thumbs lead, arms finish in a Y in line with your body.',
    'Reverse pec deck': 'Try it one arm at a time, sitting side on, for a longer range.',
    'Cross-body cable reverse fly': 'No handles: hold the cable ends and keep the wrists straight.',
    'Powell raise': 'Very light. Control it all the way down.',
    'Incline reverse dumbbell fly': 'Push the weights out, not up.',
    'Bent-over reverse fly': 'Rest your head on a support.',
    'Band pull-apart': 'Keep the shoulders down.',
    'Wide barbell row to the neck': 'Thumbless grip helps you pull with the elbows.',
    'Seated dumbbell shoulder press': 'Bench one notch from upright is kinder to the shoulders.',
    'Standing overhead press': 'Move your head back, then through once the bar passes.',
    'Pike or handstand push-up': 'Head forward of the hands, making a triangle.',
    'Overhead cable extension': 'Face away, staggered stance, let the elbows drift slightly out.',
    'Overhead dumbbell extension': 'Sit with a back support to stop arching.',
    'Incline skull crusher, behind the head': 'Keep the upper arms still and tilted back.',
    'Barbell skull crusher': 'An EZ bar is easier on the wrists.',
    'JM press': 'Start light; it takes a few sessions to find the groove.',
    'Cable pushdown': 'Rope lets you spread at the bottom; a bar lets you go heavier.',
    'Close-grip bench press': 'Hands no narrower than shoulders, to spare the wrists.',
    'Bodyweight skull crusher': 'A kitchen counter is the easiest starting height.',
    'Diamond push-up': 'Turn hands out a little if the wrists hurt.',
    'Preacher curl': 'Stop just short of locking the elbow hard at the bottom.',
    'Incline dumbbell curl': 'Turn the little finger up as you curl.',
    'Bayesian cable curl': 'Let the arm travel behind the body on every rep.',
    'Spider or chest-supported curl': 'Squeeze for two seconds at the top.',
    'One-arm dumbbell preacher curl over a bench or chair': 'A pillow over a chair back works.',
    'Barbell curl': 'Stand against a wall to stop swinging.',
    'Drag curl': 'Drag the bar up your body, elbows going back.',
    'Chin-up': 'Think of curling your body up.',
    'Band curl': 'Stand on the middle and go past failure with partials.',
    'Backpack curl': 'Load it with water bottles.',
    'Dumbbell shrug, leaning forward': 'Straps let your traps, not your grip, set the limit.',
    'Barbell shrug': 'Hold the top for a second.',
    'Cable or machine shrug': 'Stand slightly behind the handles.',
    'Pike shrug': 'Small movement: hold the top.',
    'Dumbbell wrist curl and reverse wrist curl': 'Let the weight roll to the fingers at the bottom.',
    'Zottman curl': 'Take three seconds on the way down.',
    'Reverse barbell curl': 'An EZ bar is kinder to the wrists.',
    'Dead hang': 'Use a towel over the bar to make it harder.',
    'Standing calf raise': 'Barefoot or flexible shoes. Pause at the bottom to remove the bounce.',
    'Single-leg calf raise on a step, holding weight': 'Hold the wall with one finger only.',
    'Barbell calf raise on a plate': 'Do it inside the rack with safeties.',
    'Seated calf raise': 'Full range, pause low.',
    'Cable crunch': 'Think “elbows to thighs” by rounding, not hinging.',
    'Hanging leg raise': 'Start with bent knees. Elbow straps help if grip fails.',
    'Weighted decline or floor crunch': 'Breathe out fully at the top.',
    'Ab wheel or barbell rollout': 'Round your upper back slightly and never let the hips sag.',
    'Hollow body hold': 'Press the lower back into the floor; bend the knees if it lifts.',
    'Frog sit-up': 'Soles together, knees out, to take the hips out of it.',
    'Reverse crunch': 'Roll up one vertebra at a time.',
    Plank: 'Pull elbows towards toes to make it far harder.',
    'Cable woodchop': 'Turn from the ribs, hips quiet.',
    'Decline oblique crunch': 'Aim the shoulder at the opposite hip.',
    'Hanging oblique knee raise': 'Bring both knees towards one armpit.',
    'Dumbbell side bend': 'One dumbbell only; two cancel each other out.',
    'Side plank': 'Lift the top leg when it gets easy.',
    'Pallof press': 'Hold the arms out for three seconds and resist the turn.',
    'Stomach vacuum': 'Empty stomach, breathe all the way out, draw the navel to the spine, hold 10–20 seconds.',
    'Dead bug': 'Move slowly and keep the lower back pressed down.'
};
