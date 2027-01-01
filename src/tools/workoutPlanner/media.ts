/** Photos from yuhonas/free-exercise-db (start and end position), and form tips for every exercise. */

import { savesData } from '../../core/dom';
import { pool } from '../../core/pool';
import { preloadWith } from '../../core/preloadImages';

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
    'Nordic curl': 'Floor_Glute-Ham_Raise',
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
    'Barbell skull crusher': 'EZ-Bar_Skullcrusher',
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
    'Standing calf raise': 'Standing_Calf_Raises',
    'Single-leg calf raise on a step, holding weight': 'Standing_Dumbbell_Calf_Raise',
    'Barbell calf raise on a plate': 'Standing_Barbell_Calf_Raise',
    'Seated calf raise': 'Seated_Calf_Raise',
    'Cable crunch': 'Cable_Crunch',
    'Hanging leg raise': 'Hanging_Leg_Raise',
    'Weighted decline or floor crunch': 'Weighted_Crunches',
    'Ab wheel or barbell rollout': 'Barbell_Ab_Rollout_-_On_Knees',
    'Frog sit-up': 'Frog_Sit-Ups',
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
    'Bayesian cable curl': 'Standing_One-Arm_Cable_Curl',
    'Incline skull crusher, behind the head': 'Incline_Barbell_Triceps_Extension',
    'Shrimp squat or pistol squat': 'Kettlebell_Pistol_Squat',
    'Backpack or bottle lateral raise': 'Side_Lateral_Raise',
    'Towel door row': 'Suspended_Row',
    'Bedsheet door row': 'Suspended_Row',
    'Romanian deadlift': 'Romanian_Deadlift',
    'Nordic hamstring curl': 'Floor_Glute-Ham_Raise',
    'Bodyweight squat': 'Bodyweight_Squat',
    'Neck forward bend': 'Chin_To_Chest_Stretch',
    'Isometric neck extension': 'Isometric_Neck_Exercise_-_Front_And_Back',
    'Face pull': 'Face_Pull',
    'Band external rotation': 'External_Rotation_with_Band',
    'Scapular pull-up': 'Scapular_Pull-Up',
    'Glute bridge': 'Butt_Lift_Bridge',
    'Cat-cow': 'Cat_Stretch',
    'Front leg swings': 'Front_Leg_Raises',
    'Side leg swings': 'Side_Leg_Raises'
};

const CACHE = 'everything-workout-photos-v1';
/** Photos already held in memory, by their address. */
const held = new Map<string, string>();
let hasStarted = false;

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

async function hold(url: string, answer: Response): Promise<void> {
    held.set(url, URL.createObjectURL(await answer.blob()));
}

async function fetchPhoto(store: Cache | undefined, url: string): Promise<void> {
    const answer = await fetch(url, { priority: 'low' });
    if (!answer.ok) return;
    await store?.put(url, answer.clone()).catch(() => undefined);
    await hold(url, answer);
}

async function loadAll(shown: readonly string[]): Promise<void> {
    // No storage, as in some private windows: the photos are then only held for this visit
    const store = await caches.open(CACHE).catch(() => undefined);
    const every = Object.values(PHOTOS).flatMap(addresses);
    const urls = [...new Set([...shown.filter(url => every.includes(url)), ...every])];
    await pool(urls, 6, async url => {
        const saved = await store?.match(url).catch(() => undefined);
        if (saved) await hold(url, saved).catch(() => undefined);
        else preloadWith(url, 'rest', 'workout-planner', () => fetchPhoto(store, url));
    });
}

/**
 * Fetches every photo once and keeps it, so later visits show them at once. Those already `shown` go first.
 * Not done when saving data.
 */
export function preloadPhotos(shown: readonly string[]): void {
    if (hasStarted || savesData()) return;
    hasStarted = true;
    void loadAll(shown);
}

export const videoOf = (name: string): string =>
    `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} proper form`)}`;

export const TIPS: Record<string, string> = {
    'Back extension, 45°':
        'Squeeze the glutes to come up and stop when your body is in a straight line: going past it only squeezes the lower back. Cross the arms over the chest. Bodyweight is plenty at first.',
    'Barbell deadlift':
        'Pull the slack out of the bar until you hear it click, and keep it dragging up your legs. Stop the set when your back starts to round. Doing 3–6 reps is enough: it is tiring, so do not chase high reps.',
    'Good morning':
        'Start with just the bar or less; it feels far heavier than it looks. Keep the knees soft, the bar low on your upper back and push the hips straight back until the hamstrings stretch.',
    Superman:
        'Look at the floor to keep the neck relaxed. Lift with the glutes and upper back, not by cranking the head up, and hold each rep for a second. No weight needed.',
    'Bird dog':
        'Keep the hips level, as if balancing a glass of water on your lower back. Reach long instead of high, and pause for two seconds. Slow is the whole point, so no weight.',
    'Hack squat or pendulum squat':
        'Feet low on the platform for more quad, high for more glute. Keep the whole foot flat and your back and hips pressed into the pad. Go as deep as the heels stay down.',
    'Back squat':
        'Squat shoes or 1–2 cm plates under your heels let the knees travel forward and keep you upright. Brace as if about to be punched, bar resting on the muscle of your upper back, and push the knees out over the toes. Always set the safeties.',
    'Bulgarian split squat':
        'Do the weaker leg first and match the reps on the other. Take a long stance so the front shin stays near vertical, and hold one rail or wall lightly if balance is the limit. Light dumbbells already go a long way.',
    'Sissy squat':
        'Think “knees to the floor, hips forward”, with a straight line from knees to head. A heel wedge or plate under the heels makes it far more comfortable. Hold a frame and use only body weight; it is hard enough.',
    'Leg extension, leaning back':
        'Hold the handles and pull yourself into the seat so your hips cannot lift. Pause at the top and lower slowly. Line the machine’s pivot up with your knee, and go lighter than you expect.',
    'Barbell split squat':
        'Set the stance once and do not move the feet between reps. Front heel on a small plate if the ankle is stiff. Keep the front foot flat and drop the back knee straight down, not forward.',
    'Heel-elevated goblet squat':
        'Hold the dumbbell against your chest and keep the elbows inside the knees. Push the knees out at the bottom and sit between your heels. Use a firm, flat surface under the heels, not something that rocks.',
    'Shrimp squat or pistol squat':
        'Reach your arms forward as a counterweight and start down to a box or bench so you can control the depth. Hold a wall or frame until balance is not the limit. Bodyweight is all you need.',
    'Incline dumbbell press, 30°':
        'Think of bringing your upper arms together, not of pushing the weights up. Shoulder blades back and down against the bench, wrists stacked over elbows. Go no steeper than about 30°, or the front delts take over.',
    'Barbell bench press':
        '“Bend the bar” to set the shoulders, feet planted, wrists stacked over elbows. Lower to the lower chest and press back toward your eyes. Use safeties or a spotter, and keep the glutes on the bench.',
    'Machine chest press':
        'Set the seat so the handles sit at mid chest. Keep the shoulder blades pinned to the pad, and do not lock out hard. At failure, add a few half reps from the bottom.',
    'Deficit push-up with backpack':
        'Screw your hands into the floor and keep the ribs down so the body is one straight line. Go below hand level for the stretch. Use two stable blocks or books, and add a backpack once 20 reps are easy.',
    'Cable fly or pec deck':
        'Picture hugging a barrel; lead with the elbows and keep a soft bend in them. Pause in the stretch. This does not need much weight: the stretch does the work and heavy loads turn it into a press.',
    'Dumbbell squeeze press on the floor':
        'Three seconds down, then crush the weights together before pressing. Keep the squeeze on the whole way up. Use lighter dumbbells than a normal press, as the squeeze makes it hard.',
    'Barbell floor press':
        'Stop the triceps gently on the floor; do not bounce. Keep the elbows about 45° from your sides. It is a short range, so you can use a bit more than your bench weight.',
    'Push-up':
        'Hands under the shoulders, elbows about 45° from the body, ribs down and glutes squeezed. Chest touches or nearly touches the floor. Elevate your feet to make it harder before adding reps past 25.',
    'Neck press (guillotine)':
        'Use about half your bench weight and always set safeties above your neck. Lower slowly to the collarbone. Skip it if your shoulders complain.',
    'Pull-up or chin-up':
        '“Elbows to your back pockets”, with the chest up and no kipping. Start every rep from a full hang. Too hard: jump up and lower for five seconds. Too easy: add a belt or backpack.',
    'Gironda sternum chin-up':
        'Lean back and aim your lower chest at the bar. Squeeze the shoulder blades together at the top. Start with slow negatives, and expect fewer reps than a normal chin-up.',
    'Lat pulldown':
        'Hook the thumbs over the bar and think of pulling with the elbows. Lean back slightly, pull to the upper chest and do not swing. Straps help if the grip gives up first.',
    'One-arm cable pulldown':
        'Let the shoulder rise fully at the top, then pull it down first. Kneel side on and finish with the elbow at your hip. Use a light weight: the control matters more.',
    'One-arm dumbbell row to the hip':
        'Draw an arc back to the hip, like starting a lawnmower slowly. Support yourself on a bench with a flat back and let the shoulder blade stretch forward at the bottom. Straps help if the grip gives out.',
    'Barbell row, close underhand grip':
        'Keep the bar dragging up your thighs and hold your torso still at about 45°. Pull to the lower stomach with the elbows close. Go lighter than your overhand row, as the lower back and biceps both work.',
    'Cable or band straight-arm pulldown':
        'Lean forward a little and keep the chest tall. Arms stay nearly straight; sweep them to the thighs with the elbows slightly bent. Light weight is right: heavy loads turn it into a swing.',
    'Dumbbell pullover':
        'Stop where the ribs start to flare. Keep the elbows slightly bent and reach far back until you feel the stretch in the lats. Hold one dumbbell with both hands, and keep it light.',
    'Band pulldown':
        'Kneel, and hold the bottom for two seconds. Anchor the band high and make sure it cannot slip. Lean back a little and pull to the chest.',
    'Sliding towel pulldown':
        'Keep the elbows heavy on the floor and drag your chest past your hands. Use a smooth floor and a towel or sliders. Pull slowly and keep the hips low.',
    'Bedsheet door row':
        'Knot the sheet thickly, close the door on it and test with your weight before leaning. Make sure the door closes toward you so it cannot swing. Keep the body straight and pull the elbows close.',
    'Doorframe row, one arm':
        'Put your feet close to the frame: the steeper you lean, the harder it gets. Grip firmly and keep the body in a straight line. Only use a solid frame, and switch arms every set.',
    'Towel door row':
        'Walk your feet forward to add load, pause at the chest. The door must open away from you and be firmly closed. Test your weight gently before the first rep.',
    'Chest-supported dumbbell row':
        'Start each rep by letting the blades spread, then squeeze them. Chest stays on the pad, elbows about 45°, and you do not need a heavy dumbbell. Use straps so the back limits you, not the grip.',
    'Seated cable or machine row':
        'Chest still and proud; no rocking. Reach fully forward, then pull the elbows back to the lower chest. Brace the feet on the plate and keep the shoulders down.',
    'Meadows row':
        'Stand side on in a staggered stance, overhand on the fat end, straps on. Keep the hips square and pull the elbow out and back. Wrap the end of the bar in a towel so it cannot scratch the wall.',
    'Barbell row, wide grip':
        'Overload the lowering part and keep the neck neutral. Hinge until the torso is near flat, bar to the lower chest, elbows out. Keep the knees soft and the lower back flat.',
    'Bent-over two-dumbbell row, elbows out':
        'Rest your forehead on a high bench to stop cheating. Pull the elbows wide and pause at the top. Light dumbbells are enough.',
    'Inverted row':
        'Squeeze your glutes; pause with the chest touching. Keep the body in one line and the shoulders down. Walk the feet further forward to make it harder.',
    'Inverted row under a sturdy table':
        'Bend your knees to make it easier, straighten to make it harder. Test that the table cannot tip or slide, and grip the far edge. Pull the chest to the edge and keep the body straight.',
    'Prone Y and T raise':
        'Thumbs to the ceiling. Squeeze the shoulder blades, lift from the upper back and keep the neck long. Use no weight, or a tiny one.',
    'Seated leg curl':
        'Lock the thigh pad tight and point your toes up. Lean forward a little and curl slowly: the stretch at the top of each rep is the point. Sit with the knee in line with the machine’s pivot.',
    'Barbell Romanian deadlift':
        'Flat shoes or socks. Imagine closing a car door with your backside, keep the bar against the legs and the knees soft. Stop when your hamstrings stop you, not when your back rounds.',
    'Dumbbell Romanian deadlift, B-stance':
        'About 80% of the weight stays in the front heel; the back toe only balances. Hinge back with a straight spine and keep the dumbbells close. Dumbbells do not need to be heavy.',
    'Lying leg curl':
        'Press your hips into the pad to stop them lifting. Curl until the heels near the glutes and lower slowly over three seconds. Point the toes up and do not jerk it.',
    'Nordic curl':
        'Knees on a pillow; catch yourself with your hands and push back up. Keep the hips straight, as if a rod ran through your body. Hard: use a band or a hand push at first.',
    'Dumbbell leg curl, lying':
        'Cross your ankles under the dumbbell head. Squeeze it firmly so it does not slip. Go light, and lower very slowly.',
    'Band leg curl':
        'Anchor low and keep the hips from shifting. Sit upright if you can, as it keeps the muscle longer. Choose a band you can do 10–15 slow reps with.',
    'Sliding towel leg curl':
        'Do the lowering with one leg, return with two. Keep the hips high and the body straight. Use a smooth floor and a towel or socks.',
    'Barbell hip thrust':
        'Pad the bar, shins vertical at the top, ribs down. Chin tucked and eyes forward, shoulder blades on the bench edge. Push through the whole foot and squeeze the glutes for a second.',
    'Deficit reverse lunge':
        'Hold dumbbells on the working side if balance is hard. Step back and down, front shin near vertical and the torso leaning slightly forward. Use a low, stable step.',
    '45° back extension, rounded upper back':
        'Turn your toes out slightly. Round the upper back on purpose and squeeze the glutes to come up. Stop at a straight line, and hold a plate on the chest only when bodyweight is easy.',
    'Cable kickback':
        'Kick on a diagonal, out and back. Lean on the frame, keep the hips square and the lower back still. Use light weight and squeeze at the end.',
    'Single-leg hip thrust':
        'Hug the other knee to stop the lower back arching. Drive through the heel and pause at the top. Keep the hips level.',
    'High step-up':
        'Tap the back toe only; all the drive is from the top leg. Choose a step about knee height, lean slightly forward and lower slowly. Hold dumbbells once bodyweight is easy.',
    'Reverse Nordic curl':
        'Squeeze your glutes so the hips stay straight; use a cushion under the knees. Lean back only as far as you can control. Hold a frame for safety.',
    'Cable lateral raise':
        'Run the cable behind your back and think “reach to the walls”. Raise to shoulder height with a soft elbow. It needs very little weight, and your hand should not hurry.',
    'Dumbbell lateral raise':
        'Lean a little forward, pinkies slightly up is optional. Do not shrug to start the rep, and lift the elbows, not the hands. Light dumbbells are right; if you swing, go lighter.',
    'Lu raise':
        'Use a third of your lateral raise weight. Thumbs up past shoulder height and stop if it pinches. Keep the movement smooth.',
    'Side-lying or incline lateral raise':
        'Stop before the weight points straight up, where tension disappears. Go from in front of the hip to 45–60°. Use a very light dumbbell.',
    'Lean-away lateral raise':
        'Feet close to the frame for more lean. Hold firmly with the free hand. Raise the elbow, not the wrist.',
    'Machine lateral raise':
        'Push with the elbows, hands relaxed. Line the pivot up with your shoulder and keep your back against the pad. Do not shrug.',
    'Band lateral raise':
        'Double the band to make it heavier. Stand on it and keep tension at the bottom. Add partials at the end.',
    'Backpack or bottle lateral raise':
        'Fill bottles with sand for more weight. Keep a soft elbow and lift to shoulder height. Light is fine.',
    'Cable Y-raise':
        'Thumbs lead, arms finish in a Y in line with your body. Keep the ribs down and the shoulders away from the ears. Use a light weight.',
    'Reverse pec deck':
        'Try it one arm at a time, sitting side on, for a longer range. Keep the arms nearly straight and sweep wide, not just the blades together. Light weight, as the rear delts are small.',
    'Cross-body cable reverse fly':
        'No handles: hold the cable ends and keep the wrists straight. Cables at shoulder height, left hand takes the right cable. Light weight and slow reps.',
    'Powell raise':
        'Very light. Control it all the way down. Lie on your side on a flat bench and raise from in front of you to straight up. Use a dumbbell of 1–3 kg.',
    'Incline reverse dumbbell fly':
        'Push the weights out, not up. Chest on the pad, soft elbows. Go light and pause at the top.',
    'Bent-over reverse fly':
        'Rest your head on a support. Keep the back flat, soft elbows, and lift out and wide. Light dumbbells only.',
    'Band pull-apart':
        'Keep the shoulders down. Arms straight, pull the band to your chest and pause. Use a light band for high reps.',
    'Wide barbell row to the neck':
        'Thumbless grip helps you pull with the elbows. Pull wide and high, and go lighter than your normal row. Stop if the shoulders object.',
    'Seated dumbbell shoulder press':
        'Bench one notch from upright is kinder to the shoulders. Lower to ear level and press up without clanging the dumbbells. Keep the ribs down and do not arch the back.',
    'Standing overhead press':
        'Move your head back, then through once the bar passes. Squeeze the glutes and brace the stomach. Start the bar on the front of the shoulders and press straight up.',
    'Pike or handstand push-up':
        'Head forward of the hands, making a triangle. Raise your feet to add load, and lower slowly. Use a wall or a soft floor, and build up gradually.',
    'Overhead cable extension':
        'Face away, staggered stance, let the elbows drift slightly out. Keep the upper arms by your ears and stretch deep behind the head. A rope is comfortable on the wrists.',
    'Overhead dumbbell extension':
        'Sit with a back support to stop arching. Hold one dumbbell with both hands and lower fully behind the head. Keep the elbows pointing forward.',
    'Incline skull crusher, behind the head':
        'Keep the upper arms still and tilted back. Lower past the head, not to it. Use a light bar or dumbbells.',
    'Barbell skull crusher':
        'An EZ bar is easier on the wrists. Lower the bar behind the head and keep the elbows from flaring. Do not go too heavy: the elbows pay for it.',
    'JM press':
        'Start light; it takes a few sessions to find the groove. Lower the bar toward your neck with elbows forward. Use safeties.',
    'Cable pushdown':
        'Rope lets you spread at the bottom; a bar lets you go heavier. Keep elbows pinned at your sides and the torso upright. Lock out fully and do not lean over the stack.',
    'Close-grip bench press':
        'Hands no narrower than shoulders, to spare the wrists. Elbows close and lower to the lower chest. Use safeties.',
    'Bodyweight skull crusher':
        'A kitchen counter is the easiest starting height. Use a sturdy edge. Walk the feet back to make it harder.',
    'Diamond push-up':
        'Turn hands out a little if the wrists hurt. Elbows stay close and the chest goes to the hands. Do them on your knees if the reps run out.',
    'Preacher curl':
        'Stop just short of locking the elbow hard at the bottom. Armpits on the pad and lower slowly. Go light: the stretched bottom position is hard on the elbow tendon.',
    'Incline dumbbell curl':
        'Turn the little finger up as you curl. Bench at 45–60°, elbows stay back, and let the arm hang fully. Light dumbbells.',
    'Bayesian cable curl':
        'Let the arm travel behind the body on every rep. Step forward and keep the elbow still. Use a light to moderate weight.',
    'Spider or chest-supported curl':
        'Squeeze for two seconds at the top. Chest on an incline bench, arms hanging straight down. Swinging is not possible, so keep it strict and finish near failure.',
    'One-arm dumbbell preacher curl over a bench or chair':
        'A pillow over a chair back works. Upper arm flat on the slope, and lower slowly. Use a dumbbell you can control.',
    'Barbell curl':
        'Stand against a wall to stop swinging. Elbows by your sides and a full range. An EZ bar is kinder to the wrists.',
    'Drag curl':
        'Drag the bar up your body, elbows going back. Keep it touching you the whole way. Go lighter than a normal curl.',
    'Chin-up':
        'Think of curling your body up. Underhand grip, shoulder width, and a full hang at the bottom. Add weight when 12 reps are easy.',
    'Band curl':
        'Stand on the middle and go past failure with partials. Keep the elbows still. Use a band you can curl at least 10 times.',
    'Backpack curl': 'Load it with water bottles. Hold the straps and keep your elbows still. Use a light load.',
    'Dumbbell shrug, leaning forward':
        'Straps let your traps, not your grip, set the limit. Shrug up and back, pause at the top and lower fully. Do not roll the shoulders.',
    'Barbell shrug': 'Hold the top for a second. Straight up, not rolling the shoulders. Straps help.',
    'Cable or machine shrug':
        'Stand slightly behind the handles. Straight up, hold the top, and lower fully. Straps if the grip fails.',
    'Pike shrug': 'Small movement: hold the top. Arms straight, push the floor away. Bodyweight only.',
    'Dumbbell wrist curl and reverse wrist curl':
        'Let the weight roll to the fingers at the bottom. Forearm on your thigh or bench, and move only at the wrist. Light weight and high reps; your forearms recover fast.',
    'Zottman curl':
        'Take three seconds on the way down. Palm up on the way up, turn at the top and lower palm down. Use less weight than a normal curl, as the forearms limit you.',
    'Reverse barbell curl':
        'An EZ bar is kinder to the wrists. Overhand, wrists straight, elbows still. Use about half your regular curl weight.',
    'Dead hang':
        'Use a towel over the bar to make it harder. Shoulders packed down, and breathe. Aim for 30–60 seconds.',
    'Standing calf raise':
        'Barefoot or flexible shoes. Pause at the bottom to remove the bounce and rise fully onto the big toe. Straight knees and slow reps.',
    'Single-leg calf raise on a step, holding weight':
        'Hold the wall with one finger only. Heel well below the step, hold a weight in the other hand. Slow and with a pause.',
    'Barbell calf raise on a plate':
        'Do it inside the rack with safeties. Balls of the feet on the plate and the bar on your upper back. Pause low.',
    'Seated calf raise': 'Full range, pause low. Use it only as an extra, and go a bit higher in reps.',
    'Cable crunch':
        'Think “elbows to thighs” by rounding, not hinging. Hips stay still and the weight is behind the head. Do not go too heavy: it should be a curl, not a pull.',
    'Hanging leg raise':
        'Start with bent knees. Elbow straps help if grip fails. Curl the pelvis up first and do not swing.',
    'Weighted decline or floor crunch':
        'Breathe out fully at the top. Hold the weight on the chest and curl slowly. Go slow, no pulling on the neck.',
    'Ab wheel or barbell rollout':
        'Round your upper back slightly and never let the hips sag. Start from the knees and roll only as far as you can hold. Pad under the knees.',
    'Hollow body hold':
        'Press the lower back into the floor; bend the knees if it lifts. Arms and legs just off the floor. Keep the ribs down.',
    'Frog sit-up':
        'Soles together, knees out, to take the hips out of it. Curl up one segment at a time. No weight is needed.',
    'Reverse crunch':
        'Roll up one vertebra at a time. Lift the pelvis, not the legs, and lower slowly. Keep the shoulders on the floor.',
    Plank: 'Pull elbows towards toes to make it far harder. Ribs down, glutes squeezed. Stop when the lower back sags: 30 good seconds beat a minute of sagging.',
    'Cable woodchop':
        'Turn from the ribs, hips quiet. Pull high to low across the body. Use light weight and control the return.',
    'Decline oblique crunch':
        'Aim the shoulder at the opposite hip. Hold a plate if bodyweight is easy. Slow and without pulling the neck.',
    'Hanging oblique knee raise':
        'Bring both knees towards one armpit. Curl the pelvis and avoid swinging. Straps help.',
    'Dumbbell side bend':
        'One dumbbell only; two cancel each other out. Bend straight sideways without twisting. A light weight is plenty.',
    'Side plank':
        'Lift the top leg when it gets easy. Stack the feet, elbow under the shoulder and hips high. Hold 20–40 seconds a side.',
    'Pallof press':
        'Hold the arms out for three seconds and resist the turn. Band at chest height and stand side on. A light band is enough.',
    'Stomach vacuum':
        'Empty stomach, breathe all the way out, draw the navel to the spine, hold 10–20 seconds. Do not strain, and stop if you feel dizzy.',
    'Dead bug':
        'Move slowly and keep the lower back pressed down. Opposite arm and leg reach out and only as far as you can control. No weight.'
};
