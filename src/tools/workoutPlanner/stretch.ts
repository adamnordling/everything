/**
 * The stretching side of the planner: what the research supports for each goal, the stretches, and which of them
 * fit after a training session. Doses follow the 2025 Delphi consensus and Ingram's 2025 dose meta-analysis.
 */

import { escapeHtml as esc } from '../../core/dom';
import type { Muscle } from './data';
import { photos, videoOf } from './media';

interface Stretch {
    name: string;
    /** What it stretches, in plain words. */
    where: string;
    how: string;
    /** Trained muscles it goes with after a session. */
    after: Muscle[];
    /** Moving, for a warm-up, instead of held. */
    moving?: boolean;
}

const st = (name: string, where: string, how: string, after: Muscle[] = [], moving = false): Stretch => ({
    name,
    where,
    how,
    after,
    moving
});

const STRETCHES: Stretch[] = [
    st(
        'Kneeling hip flexor stretch',
        'Front of the hip',
        'One knee down, tuck your pelvis under, then shift forward without arching your back.',
        ['glutes', 'quads']
    ),
    st(
        'Quad stretch on all fours',
        'Front thigh',
        'From a half kneel, pull the back heel towards your seat.',
        ['quads']
    ),
    st('Side-lying quad stretch', 'Front thigh', 'Lie on your side and pull the top heel back, knees together.'),
    st(
        'Standing hamstring and calf stretch',
        'Back of thigh and calf',
        'Heel forward, toes up, hinge at the hips with a flat back.',
        ['hamstrings']
    ),
    st('Lying hamstring stretch', 'Back of thigh', 'On your back, raise one straight leg and hold it with hands or a strap.'),
    st('Seated hamstring stretch', 'Back of thigh', 'Legs out, reach forward from the hips, not by rounding the back.'),
    st('Straddle stretch', 'Inner thigh and hamstrings', 'Legs wide, knees up to the ceiling, walk your hands forward.'),
    st('Butterfly stretch', 'Inner thigh', 'Soles together, sit tall, let the knees sink. Do not bounce.'),
    st('Wall calf stretch', 'Calf', 'Hands on the wall, back leg straight, heel down.', ['calves']),
    st('Soleus stretch', 'Lower calf', 'As the calf stretch, but bend the back knee and keep the heel down.'),
    st('Ankle-on-knee glute stretch', 'Glutes', 'On your back, ankle over the other knee, pull that leg in.', ['glutes']),
    st('Knee across the body', 'Glutes and lower back', 'On your back, draw one knee over to the other side.'),
    st('Child’s pose', 'Back and lats', 'Sit back on your heels and reach your arms far forward.', ['lowerback']),
    st('Cat stretch', 'Spine', 'On all fours, slowly round your back, then let it sink.', ['abs']),
    st('Overhead lat stretch', 'Lats', 'Hold something fixed, drop your hips back and reach long.', ['lats']),
    st(
        'Chest and shoulder stretch',
        'Chest, front delts and biceps',
        'Arm behind you on a wall or frame, turn your body away until you feel it.',
        ['chest', 'frontdelts', 'biceps']
    ),
    st('Cross-body shoulder stretch', 'Side and rear delts', 'Pull a straight arm across your chest.', [
        'sidedelts',
        'reardelts'
    ]),
    st('Overhead triceps stretch', 'Triceps and lats', 'Elbow up, hand down your back, help gently with the other.', [
        'triceps'
    ]),
    st('Upper back stretch', 'Upper back', 'Clasp your hands in front and push them away, chin down.', ['upperback']),
    st('Side neck stretch', 'Neck and upper traps', 'Ear towards shoulder, very gently.', ['traps']),
    st('Forearm stretch', 'Forearms', 'Kneel with palms down, fingers towards you, and lean back a little.', [
        'forearms'
    ]),
    st('World’s greatest stretch', 'Hips and upper back', 'Long lunge, elbow to the floor, then rotate open.', [], true),
    st('Inchworm', 'Hamstrings and shoulders', 'Walk your hands out to a plank and your feet back up to them.', [], true),
    st('Arm circles', 'Shoulders', 'Small to large, both directions.', [], true),
    st('Front leg swings', 'Hips and hamstrings', 'Hold a support and swing loosely, a little higher each time.', [], true),
    st('Side leg swings', 'Hips and inner thighs', 'Swing across your body and out again.', [], true)
];

export const STRETCH_GOALS = {
    general: 'General flexibility',
    front: 'Front split',
    middle: 'Middle split',
    posture: 'Better posture',
    soreness: 'Less soreness',
    warmup: 'Warm-up'
} as const;

export type StretchGoal = keyof typeof STRETCH_GOALS;

interface Goal {
    /** Whether stretching gets you there. */
    answer: string;
    /** The least worth doing, and the most that still pays. */
    minimum: string;
    best: string;
    moves: string[];
    also?: string;
}

const PLANS: Record<StretchGoal, Goal> = {
    general: {
        answer: 'Yes. Stretching reliably gives more range of motion. Lifting through a full range does so about as well.',
        minimum: '2 × 30 s per muscle, 3 days a week.',
        best: 'About 10 minutes per muscle a week. Beyond that there is little more to gain.',
        moves: [
            'Kneeling hip flexor stretch',
            'Lying hamstring stretch',
            'Wall calf stretch',
            'Ankle-on-knee glute stretch',
            'Chest and shoulder stretch',
            'Overhead lat stretch'
        ]
    },
    front: {
        answer: 'Stretching is the main tool. No good study says how long it takes: expect months, and it differs a lot between people.',
        minimum: '3 × 45 s per stretch and side, 3 days a week.',
        best: '4 × 60 s per stretch and side, 3 days a week. Finish with a few gentle tries at the split, hands on blocks or chairs.',
        moves: [
            'Kneeling hip flexor stretch',
            'Quad stretch on all fours',
            'Standing hamstring and calf stretch',
            'Lying hamstring stretch',
            'Wall calf stretch'
        ],
        also: 'Strength at long lengths helps you use the range: Romanian deadlifts and Bulgarian split squats.'
    },
    middle: {
        answer: 'Stretching helps, but the shape of your hips sets a limit, so not everyone gets flat. A pinch on the outside of the hip is a reason to stop, not to push.',
        minimum: '3 × 45 s per stretch, 3 days a week.',
        best: '4 × 60 s per stretch, 3 days a week, going a little wider over weeks, never by force.',
        moves: ['Butterfly stretch', 'Straddle stretch', 'Kneeling hip flexor stretch', 'Seated hamstring stretch'],
        also: 'Wide-stance squats and Romanian deadlifts build strength in the same range. Ease off if the inner knee hurts.'
    },
    posture: {
        answer: 'Not by stretching: studies find no change. Strengthening does help the upper back and neck, though not the lower back.',
        minimum: 'Two or three strength exercises for the upper back, twice a week.',
        best: 'Progress them like any lift: more reps or weight over time. Change position often during long sitting.',
        moves: [],
        also: 'Do these: Prone Y and T raise, Reverse pec deck or Band pull-apart, and an inverted row.'
    },
    soreness: {
        answer: 'No. Stretching before or after changes soreness by so little that you will not notice.',
        minimum: 'Nothing to do here. Stretch if it feels good.',
        best: 'What helps: raise training volume gradually, sleep enough, and keep moving lightly on sore days.',
        moves: []
    },
    warmup: {
        answer: 'Move rather than hold. Short holds under 60 s per muscle do no real harm before lifting.',
        minimum: '5 minutes of easy moving, then lighter sets of your first lift.',
        best: 'One round of these, then 2–3 warm-up sets.',
        moves: ['World’s greatest stretch', 'Inchworm', 'Arm circles', 'Front leg swings', 'Side leg swings']
    }
};

const card = (s: Stretch): string =>
    `<div class="wp-pick">
        <a class="wp-media" href="${videoOf(s.name)}" target="_blank" rel="noopener noreferrer" aria-label="Watch ${esc(s.name)}">${photos(s.name)}<span class="wp-play">▶ Watch</span></a>
        <div class="wp-info"><span><strong>${esc(s.name)}</strong></span><span>${esc(s.where)}</span><span>${esc(s.how)}</span></div></div>`;

const cards = (list: Stretch[]): string => `<div class="wp-pair">${list.map(card).join('')}</div>`;

const named = (names: string[]): Stretch[] => names.flatMap(name => STRETCHES.filter(s => s.name === name));

/** A closed list under a session: one held stretch for each muscle it trained. */
export function afterSession(muscles: Muscle[]): string {
    const held = STRETCHES.filter(s => !s.moving);
    const list = new Set(muscles.flatMap(m => held.find(s => s.after.includes(m)) ?? []));
    if (!list.size) return '';
    return `<details class="wp-after">
        <summary>Stretches after this session (optional)</summary>
        <p class="wp-note">Only for flexibility: it does not reduce soreness or injuries in any way you would notice. 2 × 30 s each.</p>
        ${cards([...list])}
    </details>`;
}

const fact = (title: string, text: string): string => `<div><h3>${title}</h3><p>${text}</p></div>`;

const FACTS = [
    fact('Good for', 'More range of motion, and less stiffness with long, regular holds.'),
    fact(
        'Not good for',
        'Soreness, posture and recovery. It is no all-round injury protection either; strength training does more there.'
    ),
    fact('How hard', 'A clear but easy pull. Harder does not work better. Breathe, and never bounce into pain.'),
    fact('Before lifting', 'Keep holds short. Long holds can lower strength for a while.'),
    fact(
        'Muscle and strength',
        'It takes very long daily holds for small gains, so lifting is the better use of the time.'
    ),
    fact('Stop if', 'You feel sharp pain, numbness or tingling, or it hurts in a joint. See a physio if it stays.')
].join('');

export function renderStretching(goal: StretchGoal): string {
    const plan = PLANS[goal];
    const chips = Object.entries(STRETCH_GOALS)
        .map(
            ([id, label]) =>
                `<button type="button" class="preset-chip-btn${id === goal ? ' active' : ''}" data-wp="stretchgoal:${id}" aria-pressed="${String(id === goal)}">${label}</button>`
        )
        .join('');
    const moves = named(plan.moves);
    return `<section class="card wp-card" aria-label="Your stretching goal">
            <h2>What do you want from stretching?</h2>
            <div class="wp-chips">${chips}</div>
            <div class="wp-how">
                <p><strong>Does it work?</strong> ${plan.answer}</p>
                <p><strong>Minimum:</strong> ${plan.minimum}</p>
                <p><strong>Best:</strong> ${plan.best}</p>
                ${plan.also ? `<p>${plan.also}</p>` : ''}
            </div>
            ${moves.length ? cards(moves) : ''}
        </section>
        <section class="card wp-guide" aria-label="Stretching basics">${FACTS}</section>
        <section class="card wp-card" aria-label="All stretches">
            <h2>All stretches</h2>
            <h3>Held</h3>
            ${cards(STRETCHES.filter(s => !s.moving))}
            <h3>Moving, for warming up</h3>
            ${cards(STRETCHES.filter(s => s.moving))}
        </section>`;
}
