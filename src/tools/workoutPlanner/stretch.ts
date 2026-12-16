/**
 * The stretching side of the planner: what the research supports for each goal, the stretches ranked per muscle, and
 * the ones that go with the routine. The ranking is judged from anatomy, not measured. Doses follow the 2025 Delphi consensus and Ingram's 2025 dose meta-analysis.
 */

import { menu } from './menu';
import { escapeHtml as esc } from '../../core/dom';
import { MUSCLES, type Muscle } from './data';
import { overall, points } from './heads';
import { meter, photos, tierMark, videoOf } from './media';

interface Stretch {
    name: string;
    how: string;
}

const st = (name: string, how: string): Stretch => ({ name, how });

const STRETCHES: Stretch[] = [
    st(
        'Kneeling hip flexor stretch',
        'One knee down, tuck your pelvis under, then shift forward without arching your back.'
    ),
    st('Quad stretch on all fours', 'From a half kneel, pull the back heel towards your seat.'),
    st('Side-lying quad stretch', 'Lie on your side and pull the top heel back, knees together.'),
    st('Standing hamstring and calf stretch', 'Heel forward, toes up, hinge at the hips with a flat back.'),
    st('Lying hamstring stretch', 'On your back, raise one straight leg and hold it with hands or a strap.'),
    st('Seated hamstring stretch', 'Legs out, reach forward from the hips, not by rounding the back.'),
    st('Straddle stretch', 'Legs wide, knees up to the ceiling, walk your hands forward.'),
    st('Butterfly stretch', 'Soles together, sit tall, let the knees sink. Do not bounce.'),
    st('Wall calf stretch', 'Hands on the wall, back leg straight, heel down.'),
    st('Soleus stretch', 'As the calf stretch, but bend the back knee and keep the heel down.'),
    st('Ankle-on-knee glute stretch', 'On your back, ankle over the other knee, pull that leg in.'),
    st('Knee across the body', 'On your back, draw one knee over to the other side.'),
    st('Child’s pose', 'Sit back on your heels and reach your arms far forward.'),
    st('Cat stretch', 'On all fours, slowly round your back, then let it sink.'),
    st('Overhead lat stretch', 'Hold something fixed, drop your hips back and reach long.'),
    st('Chest and shoulder stretch', 'Arm behind you on a wall or frame, turn your body away until you feel it.'),
    st('Hands-behind-head chest stretch', 'Hands behind your head, draw the elbows back and lift the chest.'),
    st('Standing biceps stretch', 'Arms straight behind you, palms down, raise them until you feel it.'),
    st('Cross-body shoulder stretch', 'Pull a straight arm across your chest.'),
    st('Overhead triceps stretch', 'Elbow up, hand down your back, help gently with the other.'),
    st('Upper back stretch', 'Clasp your hands in front and push them away, chin down.'),
    st('Side neck stretch', 'Ear towards shoulder, very gently.'),
    st('Forearm stretch', 'Kneel with palms down, fingers towards you, and lean back a little.'),
    st('Standing side bend stretch', 'Reach one arm up and over, hips still.'),
    st('World’s greatest stretch', 'Long lunge, elbow to the floor, then rotate open.'),
    st('Inchworm', 'Walk your hands out to a plank and your feet back up to them.'),
    st('Arm circles', 'Small to large, both directions.'),
    st('Front leg swings', 'Hold a support and swing loosely, a little higher each time.'),
    st('Side leg swings', 'Swing across your body and out again.')
];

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

const AREAS: Area[] = [
    area(
        'quads',
        { 'Quad stretch on all fours': 'SA', 'Side-lying quad stretch': 'AA', 'Kneeling hip flexor stretch': 'B-' },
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
    area('glutes', { 'Ankle-on-knee glute stretch': 'S', 'Knee across the body': 'A' }),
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
    area('lats', { 'Overhead lat stretch': 'S', 'Child’s pose': 'B', 'Overhead triceps stretch': 'C' }),
    area('upperback', { 'Upper back stretch': 'A', 'Child’s pose': 'C' }),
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
    area('traps', { 'Side neck stretch': 'S' }),
    area('forearms', { 'Forearm stretch': 'S--' }, 'Flexors', 'Extensors', 'Brachioradialis'),
    area('obliques', { 'Standing side bend stretch': 'A' }),
    { name: 'Hip flexors', parts: ['Hip flexors'], ratings: { 'Kneeling hip flexor stretch': 'S' } },
    { name: 'Inner thigh', parts: ['Inner thigh'], ratings: { 'Straddle stretch': 'S', 'Butterfly stretch': 'A' } },
    {
        name: 'Warm-up (moving)',
        parts: ['Warm-up'],
        ratings: {
            'World’s greatest stretch': 'S',
            Inchworm: 'A',
            'Front leg swings': 'A',
            'Side leg swings': 'A',
            'Arm circles': 'B'
        }
    }
];

// What stretching does well comes first, what it does not do comes last
export const STRETCH_TABS = {
    general: 'General flexibility',
    routine: 'For your routine',
    front: 'Front split',
    middle: 'Middle split',
    warmup: 'Warm-up',
    posture: 'Better posture',
    soreness: 'Less soreness'
} as const;

export type StretchTab = keyof typeof STRETCH_TABS;

interface Goal {
    /** Whether stretching gets you there. */
    answer: string;
    /** The least worth doing, and the most that still pays. */
    minimum: string;
    best: string;
    moves: string[];
    also?: string;
}

const PLANS: Record<Exclude<StretchTab, 'routine'>, Goal> = {
    general: {
        answer: 'Yes. Stretching reliably gives more range of motion. Lifting through a full range does so about as well.',
        minimum: '2 × 30 s per muscle, 3 days a week.',
        best: 'About 10 minutes per muscle a week. Beyond that there is little more to gain.',
        moves: [
            'Kneeling hip flexor stretch',
            'Lying hamstring stretch',
            'Chest and shoulder stretch',
            'Wall calf stretch',
            'Ankle-on-knee glute stretch',
            'Overhead lat stretch',
            'Quad stretch on all fours',
            'Butterfly stretch',
            'Overhead triceps stretch',
            'Child’s pose'
        ]
    },
    front: {
        answer: 'Stretching is the main tool. No good study says how long it takes: expect months, and it differs a lot between people.',
        minimum: '3 × 45 s per stretch and side, 3 days a week.',
        best: '4 × 60 s per stretch and side, 3 days a week. Finish with a few gentle tries at the split, hands on blocks or chairs.',
        moves: [
            'Kneeling hip flexor stretch',
            'Lying hamstring stretch',
            'Quad stretch on all fours',
            'Standing hamstring and calf stretch',
            'Wall calf stretch'
        ],
        also: 'Strength at long lengths helps you use the range: Romanian deadlifts and Bulgarian split squats.'
    },
    middle: {
        answer: 'Stretching helps, but the shape of your hips sets a limit, so not everyone gets flat. A pinch on the outside of the hip is a reason to stop, not to push.',
        minimum: '3 × 45 s per stretch, 3 days a week.',
        best: '4 × 60 s per stretch, 3 days a week, going a little wider over weeks, never by force.',
        moves: ['Straddle stretch', 'Butterfly stretch', 'Kneeling hip flexor stretch', 'Seated hamstring stretch'],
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
        moves: ['World’s greatest stretch', 'Front leg swings', 'Inchworm', 'Side leg swings', 'Arm circles']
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
const rankedIn = (a: Area): Stretch[] => {
    const total = (s: Stretch): number => a.parts.reduce((sum, _, i) => sum + score(a, s.name, i), 0);
    const worst = (s: Stretch): number => Math.min(...reachable(a).map(i => score(a, s.name, i)));
    return STRETCHES.filter(s => rating(a, s.name)).sort((x, y) => worst(y) - worst(x) || total(y) - total(x));
};

/** A stretch rated for one area, with a note on what it is picked for. */
const card = (a: Area, s: Stretch, note = '', mark = tierMark(tierOf(a, s.name))): string =>
    `<div class="wp-pick">
        <a class="wp-media" href="${videoOf(s.name)}" target="_blank" rel="noopener noreferrer" aria-label="Watch ${esc(s.name)}">${photos(s.name)}<span class="wp-play">▶ Watch</span></a>
        <div class="wp-info"><span>${mark}<strong>${esc(s.name)}</strong></span>${note ? `<span>${note}</span>` : ''}<span>${s.how}</span>${dots(a, s.name)}</div></div>`;

/** One stretch for the whole muscle when it reaches every part well, else the best one for each part. */
function picksFor(a: Area): string {
    const list = rankedIn(a);
    const [top] = list;
    if (!top) return '';
    const parts = reachable(a);
    const lower = a.name.toLowerCase();
    if (parts.every(i => score(a, top.name, i) >= 3)) return card(a, top, `For all of ${lower}`);
    const picks = new Map<Stretch, string[]>();
    for (const i of parts) {
        const best = list.reduce((b, s) => (score(a, s.name, i) > score(a, b.name, i) ? s : b), top);
        picks.set(best, [...(picks.get(best) ?? []), (a.parts[i] ?? '').toLowerCase()]);
    }
    return [...picks].map(([s, names]) => card(a, s, `For the ${names.join(' and ')} of the ${lower}`)).join('');
}

export interface Session {
    name: string;
    muscles: Muscle[];
}

function fromRoutine(sessions: Session[]): string {
    const days = sessions.map(session => {
        const rows = [...new Set(session.muscles)].flatMap(muscle => {
            const a = AREAS.find(x => x.muscle === muscle);
            const picks = a ? picksFor(a) : '';
            return a && picks ? [`<h5>${a.name}</h5><div class="wp-pair">${picks}</div>`] : [];
        });
        return `<div class="wp-blocks"><h3>${session.name}</h3>${rows.join('')}</div>`;
    });
    return `<p class="wp-note">Matched to the muscles in your routine, 2 × 30 s each. Only for flexibility: it does not noticeably reduce soreness or injuries.</p>${days.join('')}`;
}

/** The goal's answer and doses, then its stretches ranked, the most useful first. */
function forGoal(id: Exclude<StretchTab, 'routine'>): string {
    const plan = PLANS[id];
    const moves = plan.moves.flatMap(name => {
        const s = STRETCHES.find(x => x.name === name);
        const best = (x: Area): number => Math.max(0, ...x.parts.map((_, i) => score(x, name, i)));
        const a = AREAS.reduce<Area | undefined>(
            (found, x) => (best(x) > (found ? best(found) : 0) ? x : found),
            undefined
        );
        return s && a ? [{ a, s }] : [];
    });
    // A number instead of a tier: a grade for one muscle would seem to argue with the order
    const cards = moves.map(({ a, s }, i) => card(a, s, a.name, `<b class="wp-tier is-s">${String(i + 1)}.</b>`));
    return `<div class="wp-how">
            <p><strong>Does it work?</strong> ${plan.answer}</p>
            <p><strong>Minimum:</strong> ${plan.minimum}</p>
            <p><strong>Best:</strong> ${plan.best}</p>
            ${plan.also ? `<p>${plan.also}</p>` : ''}
        </div>
        ${cards.length ? `<h3>Ranked, most useful first</h3><div class="wp-pair">${cards.join('')}</div>` : ''}`;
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
                    <summary>${tierMark(tierOf(a, s.name))}<strong>${esc(s.name)}</strong></summary>
                    ${photos(s.name)}
                    ${dots(a, s.name)}
                    <dl>
                        <dt>How</dt><dd>${s.how}</dd>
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

export function renderStretching(tab: StretchTab, sessions: Session[], open: Set<string>): string {
    const chips = Object.entries(STRETCH_TABS)
        .map(
            ([id, label]) =>
                `<button type="button" class="preset-chip-btn${id === tab ? ' active' : ''}" data-wp="stretchtab:${id}" aria-pressed="${String(id === tab)}">${label}</button>`
        )
        .join('');
    return `<section class="card wp-card" aria-label="Your stretches">
            ${menu('stretch', chips)}
            ${tab === 'routine' ? fromRoutine(sessions) : forGoal(tab)}
        </section>
        <section class="card wp-card" aria-label="Stretch tier lists">
            <h2>Best stretches per muscle</h2>
            <p class="wp-note">Five dots reaches that part fully. Ranked from anatomy, not measured in studies.</p>
            <div>${tierList(open)}</div>
        </section>
        <section class="card wp-guide" aria-label="Stretching basics">${FACTS}</section>`;
}
