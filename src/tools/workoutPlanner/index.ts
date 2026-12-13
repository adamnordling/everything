import { copyText, escapeHtml as esc, req } from '../../core/dom';
import { readList, readRecord, writeJson } from '../../core/storage';
import { ANATOMY, EQUIPMENT, MUSCLES, PRESETS, type Equipment, type Exercise, type Muscle } from './data';
import { GUIDE } from './guide';
import { GROUPS, HINGE_BACK, LOWER_BACK, headRatings, rate, verdict, type Group } from './heads';
import { TIPS, photos, preloadPhotos, videoOf } from './media';
import {
    DAYS,
    GOALS,
    LEVELS,
    ORDERS,
    STYLES,
    VOLUMES,
    allRound,
    buildPlan,
    canDo,
    prescription,
    ranked,
    type Day,
    type Line,
    type Plan,
    type Profile
} from './plan';
import { STRETCH_GOALS, afterSession, renderStretching, type StretchGoal } from './stretch';
import template from './workoutPlannerView.html?raw';
import './workoutPlanner.css';

const STORAGE_KEY = 'everything:workout-planner:v1';
const VIEW_KEY = 'everything:workout-planner:view:v1';
const MODES = { strength: 'Strength', stretching: 'Stretching' } as const;
/** Exercises traded for their "Or instead", kept apart from the profile as they change no plan. */
const SWAPS_KEY = 'everything:workout-planner:swaps:v1';
/** Muscles given an exercise on request. */
const EXTRAS_KEY = 'everything:workout-planner:extras:v1';
const ALL_MUSCLES = Object.keys(MUSCLES) as Muscle[];

const loadKeys = (key: string): Set<string> =>
    new Set(readList(key).flatMap(item => ('key' in item && typeof item.key === 'string' ? [item.key] : [])));

const saveKeys = (key: string, keys: Set<string>): void => {
    writeJson(
        key,
        [...keys].map(value => ({ key: value }))
    );
};

function loadProfile(): Profile {
    const saved = readRecord(STORAGE_KEY) as Partial<Profile>;
    // Only accept known options: the value may come from an imported backup
    return {
        equipment: Array.isArray(saved.equipment) ? saved.equipment.filter(e => Object.hasOwn(EQUIPMENT, e)) : [],
        goal: saved.goal && Object.hasOwn(GOALS, saved.goal) ? saved.goal : 'muscle',
        level: saved.level && Object.hasOwn(LEVELS, saved.level) ? saved.level : 'beginner',
        days: DAYS.find(d => d === saved.days) ?? 'auto',
        style: saved.style && Object.hasOwn(STYLES, saved.style) ? saved.style : 'auto',
        order: saved.order && Object.hasOwn(ORDERS, saved.order) ? saved.order : 'az',
        volume: saved.volume && Object.hasOwn(VOLUMES, saved.volume) ? saved.volume : 'auto',
        skip: Array.isArray(saved.skip) ? saved.skip.filter(m => Object.hasOwn(MUSCLES, m)) : []
    };
}

const chip = (action: string, label: string, on: boolean): string =>
    `<button type="button" class="preset-chip-btn${on ? ' active' : ''}" data-wp="${action}" aria-pressed="${String(on)}">${label}</button>`;

const row = (label: string, chips: string): string =>
    `<div class="wp-row"><span class="wp-label">${label}</span><div class="wp-chips">${chips}</div></div>`;

function renderSetup(p: Profile): string {
    const same = (items: Equipment[]): boolean =>
        items.length === p.equipment.length && items.every(e => p.equipment.includes(e));
    const options = (kind: string, values: Record<string, string>, on: string): string =>
        Object.entries(values)
            .map(([id, label]) => chip(`${kind}:${id}`, label, on === id))
            .join('');
    return [
        row('Start from', PRESETS.map((s, i) => chip(`preset:${String(i)}`, s.label, same(s.equipment))).join('')),
        row(
            'You have',
            (Object.keys(EQUIPMENT) as Equipment[])
                .map(e => chip(`equipment:${e}`, EQUIPMENT[e], p.equipment.includes(e)))
                .join('')
        ),
        row('Goal', options('goal', GOALS, p.goal)),
        row('Experience', options('level', LEVELS, p.level)),
        row(
            'Days a week',
            [
                chip('days:auto', 'Choose for me', p.days === 'auto'),
                ...DAYS.map(d => chip(`days:${String(d)}`, String(d), p.days === d))
            ].join('')
        ),
        row('Split', options('style', STYLES, p.style)),
        row('Sets', options('volume', { auto: 'Choose for me', ...VOLUMES }, p.volume)),
        row('Train directly', ALL_MUSCLES.map(m => chip(`skip:${m}`, MUSCLES[m], !p.skip.includes(m))).join(''))
    ].join('');
}

/** What a set of this works, main muscle first. */
const works = (muscle: Muscle, e: Exercise): string =>
    `${MUSCLES[muscle]}${e.also.length ? ` · also ${e.also.map(m => MUSCLES[m].toLowerCase()).join(', ')}` : ''}`;

const video = (name: string, label: string): string =>
    `<a href="${videoOf(name)}" target="_blank" rel="noopener noreferrer">${label}</a>`;

/** The headings a session is shown under, in the order best trained. */
const BLOCKS: [string, Muscle[]][] = [
    ['Quads', ['quads']],
    ['Chest', ['chest']],
    ['Back', ['lats', 'upperback', 'lowerback', 'traps']],
    ['Hamstrings', ['hamstrings']],
    ['Glutes', ['glutes']],
    ['Shoulders', ['frontdelts', 'sidedelts', 'reardelts']],
    ['Triceps', ['triceps']],
    ['Biceps', ['biceps']],
    ['Abs', ['abs', 'obliques', 'deepcore']],
    ['Calves', ['calves']],
    ['Forearms', ['forearms']]
];

const blocksIn = (order: Profile['order']): typeof BLOCKS =>
    order === 'az' ? [...BLOCKS].sort(([a], [b]) => a.localeCompare(b)) : BLOCKS;

const tierMark = (tier: string): string => `<b class="wp-tier is-${tier.replace('+', 'plus').toLowerCase()}">${tier}</b>`;

/** Head ratings as dots out of five. */
const DOTS: Record<string, number> = { 'S+': 5, S: 5, A: 4, B: 3, C: 2 };

const BACK: Muscle[] = ['lats', 'upperback', 'lowerback'];

/** "Lats (back width)" is too long beside its dots. */
const shortName = (muscle: Muscle): string => MUSCLES[muscle].replace(/ \(.*\)$/, '');

interface Meter {
    name: string;
    muscle: Muscle;
    letter: string;
}

/** The rows that always belong to an exercise: its heads or neighbours, else the muscle itself. */
function ownMeters(muscle: Muscle, e: Exercise): Meter[] {
    if (BACK.includes(muscle)) {
        const rating = GROUPS.find(g => g.name === 'Back')?.ratings[e.name] ?? HINGE_BACK[e.name] ?? '--';
        const letters = [rating[0] ?? '-', rating[1] ?? '-', LOWER_BACK[e.name] ?? '-'];
        return BACK.map((part, i) => ({ name: shortName(part), muscle: part, letter: letters[i] ?? '-' }));
    }
    const group = GROUPS.find(g => g.parts.some(p => p.muscle === muscle));
    const rating = group?.ratings[e.name];
    return group && rating
        ? group.parts.map((part, i) => ({ name: part.name, muscle: part.muscle, letter: rating[i] ?? '-' }))
        : [{ name: shortName(muscle), muscle, letter: e.tier }];
}

/** How hard each part is worked, and what else gets some of it. */
function meters(muscle: Muscle, e: Exercise): string {
    const own = ownMeters(muscle, e);
    const shown = own.map(row => row.muscle);
    const helped = e.also
        .filter(m => !shown.includes(m))
        .map(m => ({ name: shortName(m), muscle: m, letter: (m === 'lowerback' && LOWER_BACK[e.name]) || 'C' }));
    const bars = [...own, ...helped].map(({ name, letter }) => {
        const dots = DOTS[letter] ?? 0;
        return `<span class="wp-meter is-${letter.replace('+', 'plus').toLowerCase()}" role="img" aria-label="${name}: ${String(dots)} of 5"><span>${name}</span><b>${'●'.repeat(dots)}</b><i>${'●'.repeat(5 - dots)}</i></span>`;
    });
    return `<span class="wp-meters">${bars.join('')}</span>`;
}

/** What every exercise shows, whether it is in the routine or only offered. */
const facts = (l: Pick<Line, 'muscle' | 'exercise' | 'sets' | 'reps' | 'rest'>): string =>
    `<span>${tierMark(l.exercise.tier)}<strong>${esc(l.exercise.name)}</strong></span>
    <span>${String(l.sets)} × ${l.reps} · rest ${l.rest}</span>
    ${meters(l.muscle, l.exercise)}`;

/** An exercise in the routine: full strength, with its video. */
const picked = (l: Line, removeKey: string | undefined): string => {
    const remove = removeKey ? ` data-wp="extra:${esc(removeKey)}"` : '';
    // The hint is the button, so that keyboards reach what a press on the card does
    const hint = removeKey ? `<button type="button" class="wp-hint"${remove}>Press to hide again</button>` : '';
    const shots = photos(l.exercise.name);
    return `<div class="wp-pick${removeKey ? ' is-added' : ''}"${remove}>
        <a class="wp-media${shots ? '' : ' is-plain'}" href="${videoOf(l.exercise.name)}" target="_blank" rel="noopener noreferrer" aria-label="Watch ${esc(l.exercise.name)}">${shots}<span class="wp-play">▶ Watch</span></a>
        <div class="wp-info">${facts(l)}${hint}</div></div>`;
};

/** An exercise on offer: faded, and the whole of it takes it into the routine. */
const offered = (l: Parameters<typeof facts>[0], action: string, hint: string): string =>
    `<button type="button" class="wp-pick is-off" data-wp="${esc(action)}">${photos(l.exercise.name)}<span class="wp-info">${facts(l)}
        <span class="wp-hint">${hint}</span></span></button>`;

/**
 * A muscle with its routine on the left and alternatives on the right. An all-round exercise gets a row for the whole
 * muscle and its parts are optional; otherwise each part's row starts with what the routine does for it.
 */
function muscleRows(plan: Plan, day: Day, line: Line, p: Profile): string {
    const { muscle } = line;
    const pool = ranked(muscle, p.equipment).filter(e => canDo(e, p.equipment));
    const lines = day.lines.filter(l => l.muscle === muscle);
    const routine = lines.filter(l => l === line || l.helper).map(l => l.exercise);
    const added = lines.filter(l => l.extra?.includes('+')).map(l => l.exercise);
    const names = headRatings(muscle, line.exercise).map(h => h.name);
    const score = (e: Exercise, i: number): number => headRatings(muscle, e)[i]?.score ?? 0;
    const total = (e: Exercise): number => names.reduce((sum, _, i) => sum + score(e, i), 0);
    const best = (i: number, skip: Exercise[]): Exercise[] =>
        pool
            .filter(e => !skip.includes(e) && score(e, i) > 0)
            .sort((a, b) => score(b, i) - score(a, i) || total(b) - total(a));
    const pair = [line.exercise, ...(line.swap ? [line.swap] : [])];

    // An exercise looks the same in every row it appears in
    const card = (exercise: Exercise, head: string): string => {
        const own = lines.find(l => l.exercise === exercise);
        if (own) return picked(own, own.extra);
        const sets = exercise === line.swap ? line.sets : plan.low ? 1 : 2;
        const shown = { muscle, exercise, sets, ...prescription(exercise, p.goal) };
        return exercise === line.swap
            ? offered(shown, `swap:${line.key}`, 'Press to do this instead')
            : offered(
                  shown,
                  `extra:${day.name}/${muscle}+${exercise.name}`,
                  `Press to add it, for more ${head.toLowerCase()}`
              );
    };

    let rows: { title: string; head: string; cards: Exercise[] }[];
    if (allRound(muscle, line.exercise)) {
        const title = names.length ? `All of ${shortName(muscle).toLowerCase()}` : shortName(muscle);
        rows = [
            { title, head: title, cards: pair },
            ...names.map((head, i) => ({ title: `Optional: ${head}`, head, cards: best(i, pair).slice(0, 2) }))
        ];
    } else {
        const lefts = names.map((_, i) => routine.reduce((a, b) => (score(b, i) > score(a, i) ? b : a)));
        // The alternative to the main exercise sits in the row where that one does most
        const at = lefts.reduce(
            (found, e, i) =>
                e === line.exercise && (found < 0 || score(e, i) > score(e, found)) ? i : found,
            -1
        );
        rows = names.map((head, i) => {
            const left = lefts[i] ?? line.exercise;
            const right = i === at && line.swap ? line.swap : best(i, routine)[0];
            return { title: head, head, cards: right ? [left, right] : [left] };
        });
    }
    // Whatever is being done must stay in sight, also when no row above holds it
    const listed = new Set(rows.flatMap(row => row.cards));
    const rest = [...routine, ...added].filter(e => !listed.has(e));
    if (rest.length) {
        const cards = rest.includes(line.exercise) && line.swap ? [...rest, line.swap] : rest;
        rows.push({ title: 'Also in your routine', head: shortName(muscle), cards });
    }
    return rows
        .filter(row => row.cards.length)
        .map(
            row =>
                `<h5>${row.title}</h5><div class="wp-pair">${row.cards.map(e => card(e, row.head)).join('')}</div>`
        )
        .join('');
}

/** Why a muscle got no exercise: the lifts that train it anyway, and a way to get one regardless. */
function coveredNote(plan: Plan, day: Day, muscle: Muscle, p: Profile): string {
    const lifts = plan.days.flatMap(d =>
        d.lines
            .filter(l => l.exercise.also.includes(muscle))
            .map(l => `${l.exercise.name}${d === day ? '' : ` (${d.name})`}`)
    );
    const from = lifts.length ? [...new Set(lifts)].join(', ') : 'your other lifts';
    const add = ranked(muscle, p.equipment).some(e => canDo(e, p.equipment))
        ? ` <button type="button" class="wp-swap" data-wp="extra:${esc(`${day.name}/${muscle}`)}">Give me an exercise anyway</button>`
        : '';
    return `<p class="wp-note">Enough ${MUSCLES[muscle].toLowerCase()} from ${esc(from)}.${add}</p>`;
}

function planDay(plan: Plan, d: Day, p: Profile): string {
    const blocks = blocksIn(p.order)
        .map(([name, muscles]) => {
            const lines = d.lines.filter(l => muscles.includes(l.muscle));
            const covered = d.covered.filter(m => muscles.includes(m));
            if (!lines.length && !covered.length) return '';
            return `<section><h4>${name}</h4>
            ${lines
                .filter(l => !l.helper && !l.extra?.includes('+'))
                .map(l => muscleRows(plan, d, l, p))
                .join('')}
            ${covered.map(m => coveredNote(plan, d, m, p)).join('')}</section>`;
        })
        .join('');
    const stretches = afterSession(sorted(d.lines, p.order).map(l => l.muscle));
    const times = d.times > 1 ? `do this ${String(d.times)}× a week · ` : '';
    return `<div><h3>${d.name} <small>${times}about ${String(d.minutes)} min</small></h3><div class="wp-blocks">${blocks}</div>${stretches}</div>`;
}

function renderPlan(plan: Plan, p: Profile, picked: number): string {
    const long = plan.days.some(d => d.minutes > 80);
    // One repeated session needs no weekday picker
    const single = plan.days.length === 1;
    const today = plan.week[picked] ?? plan.week[0];
    const session = plan.days.find(d => d.name === today?.session) ?? plan.days[0];
    const weekdays = single
        ? `<p class="wp-note">Same session ${plan.week.map(w => w.weekday).join(', ')}.</p>`
        : `<div class="wp-chips">${plan.week.map((w, i) => chip(`weekday:${String(i)}`, `${w.weekday} · ${w.session}`, w === today)).join('')}</div>`;
    const days = session ? planDay(plan, session, p) : '';
    const volume = plan.volume
        .filter(v => v.target)
        .map(
            v =>
                `<li class="${v.sets < v.target * 0.8 ? 'is-low' : ''}">${MUSCLES[v.muscle]}<b>${String(v.sets)} / ${String(v.target)}</b></li>`
        )
        .join('');
    return `<h2>${plan.title}</h2>
        ${plan.chosen.length ? `<p class="wp-note">Chosen for you: ${plan.chosen.join(' ')}</p>` : ''}
        <p class="wp-note">Order: put what you most want to grow first, and big lifts before small ones. Keep abs, calves and forearms last: a tired grip or midsection limits the heavy lifts.</p>
        <div class="wp-chips">${Object.entries(ORDERS)
            .map(([id, label]) => chip(`order:${id}`, label, p.order === id))
            .join('')}</div>
        ${weekdays}
        <div class="wp-how"><strong>How to read the routine</strong>
            <p>Your routine is on the left, alternatives on the right. When one exercise is good for every part of a muscle, it stands alone at the top and the rows under it are optional. Otherwise the routine takes what it needs to cover each part. One exercise can be good for several parts, so it may show more than once.</p>
            <p>Bright cards are your workout. Faded cards are optional: press one to add it, or to swap it in where it says so, and press an added one to hide it again.</p>
            <p>Dots show how hard an exercise works each part, five being the most.</p></div>
        <p class="wp-note">${plan.low ? `Take every set to failure: the last rep you can do with good form.${p.goal === 'strength' ? ' On heavy 3–6 rep lifts, stop one rep short.' : ''} More sets would still build more; this trades some growth for time.` : 'Finish most sets with 1–3 good reps left.'}</p>
        ${p.style === 'ppl' && plan.week.length < 3 ? '<p class="wp-note">Two days of push / pull / legs never reaches your legs. Pick full body, upper / lower or “Choose for me”.</p>' : ''}
        ${long ? '<p class="wp-note">Sessions this long are easier with more days, fewer muscles trained directly, or supersets of different muscles.</p>' : ''}
        <div class="wp-days">${days}</div>
        <h3>Weekly sets per muscle</h3>
        <p class="wp-note">Done / aimed for. A main set counts 1, a helping set ½. Amber means under target.</p>
        <ul class="wp-volume">${volume}</ul>`;
}

const attrs = (key: string, open: Set<string>): string => `data-key="${esc(key)}"${open.has(key) ? ' open' : ''}`;

/** One exercise that opens to its photos and reasoning. */
function entry(
    muscle: Muscle,
    e: Exercise,
    equipment: Equipment[],
    key: string,
    open: Set<string>,
    tier = e.tier
): string {
    const missing = e.needs.filter(n => !equipment.includes(n)).map(n => EQUIPMENT[n]);
    return `<details class="wp-exercise${missing.length ? ' is-off' : ''}" ${attrs(key, open)}>
        <summary>${tierMark(tier)}<strong>${esc(e.name)}</strong>${missing.length ? `<span>Needs: ${missing.join(', ')}</span>` : ''}</summary>
        ${photos(e.name)}
        ${meters(muscle, e)}
        <dl>
            <dt>Why</dt><dd>${esc(e.why)}</dd>
            <dt>How</dt><dd>${esc(e.how)}</dd>
            <dt>Tip</dt><dd>${esc(TIPS[e.name] ?? '')}</dd>
            <dt>Works</dt><dd>${works(muscle, e)}</dd>
            <dt>Watch</dt><dd>${video(e.name, 'Videos of the form')}</dd>
        </dl>
    </details>`;
}

/** A muscle with several heads: a tab for all of them together and one for each. */
function headsCard(group: Group, p: Profile, open: Set<string>, tab: number): string {
    const wanted = group.parts.filter(part => !p.skip.includes(part.muscle));
    if (!wanted.length) return '';
    const part = wanted[tab - 1];
    const list = rate(group, wanted, p.equipment, part);
    const all = rate(group, wanted, p.equipment);
    const best = all.find(r => canDo(r.exercise, p.equipment));
    const tabs =
        wanted.length > 1
            ? `<div class="wp-chips">${['All', ...wanted.map(w => w.name)].map((name, i) => chip(`tab:${group.name}/${String(i)}`, name, i === (part ? tab : 0))).join('')}</div>`
            : '';
    const items = list
        .map(r =>
            entry(r.muscle, r.exercise, p.equipment, `${group.name}/${String(tab)}/${r.exercise.name}`, open, r.tier)
        )
        .join('');
    return `<details class="wp-muscle" ${attrs(group.name, open)}>
        <summary><strong>${group.name}</strong><span>${best ? esc(best.exercise.name) : 'See inside'}</span></summary>
        <p class="wp-note">${group.note}</p>
        <p class="wp-verdict">${esc(verdict(group, wanted, p.equipment, part))}</p>
        ${tabs}
        ${items || '<p class="wp-note">No exercise trains every part at once. Pick a tab.</p>'}
    </details>`;
}

function renderTiers(p: Profile, open: Set<string>, tabs: Map<string, number>): string {
    const cards = ALL_MUSCLES.map((muscle): [string, string] => {
        const group = GROUPS.find(g => g.parts.some(part => part.muscle === muscle));
        if (group) {
            // Listed once, where its first muscle would be
            const first = ALL_MUSCLES.find(m => group.parts.some(part => part.muscle === m));
            return [group.name, muscle === first ? headsCard(group, p, open, tabs.get(group.name) ?? 0) : ''];
        }
        if (p.skip.includes(muscle)) return [MUSCLES[muscle], ''];
        const list = ranked(muscle, p.equipment);
        const best = list.find(e => canDo(e, p.equipment));
        const html = `<details class="wp-muscle" ${attrs(muscle, open)}>
            <summary><strong>${MUSCLES[muscle]}</strong><span>${best ? esc(best.name) : 'Nothing with this equipment'}</span></summary>
            <p class="wp-note">${ANATOMY[muscle]}</p>
            ${list.map(e => entry(muscle, e, p.equipment, `${muscle}/${e.name}`, open)).join('')}
        </details>`;
        return [MUSCLES[muscle], html];
    });
    return cards
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([, html]) => html)
        .join('');
}

const sorted = (lines: Line[], order: Profile['order']): Line[] =>
    blocksIn(order).flatMap(([, muscles]) => lines.filter(l => muscles.includes(l.muscle)));

const asText = (plan: Plan, p: Profile): string =>
    plan.days
        .map(
            d =>
                `${d.name}${d.times > 1 ? ` (${String(d.times)}x a week)` : ''}\n${sorted(d.lines, p.order)
                    .map(l => `- ${l.exercise.name}: ${String(l.sets)} x ${l.reps}, rest ${l.rest}`)
                    .join('\n')}`
        )
        .join('\n\n');

export function initWorkoutPlanner(view: HTMLElement): void {
    view.innerHTML = template;
    const profile = loadProfile();
    const swapped = loadKeys(SWAPS_KEY);
    const extras = loadKeys(EXTRAS_KEY);
    /** Open tier-list entries, so a redraw leaves them as they were. */
    const open = new Set<string>();
    /** The head shown in each muscle group; 0 is all of them. */
    const tabs = new Map<string, number>();
    const saved = readRecord(VIEW_KEY);
    let mode: keyof typeof MODES = saved['mode'] === 'stretching' ? 'stretching' : 'strength';
    let stretchGoal: StretchGoal =
        typeof saved['goal'] === 'string' && saved['goal'] in STRETCH_GOALS ? (saved['goal'] as StretchGoal) : 'general';
    /** The training day on screen. */
    let weekday = 0;
    const setup = req('#wp-setup', view);
    const planOut = req('#wp-plan', view);
    const tiers = req('#wp-tiers', view);
    req('#wp-guide', view).innerHTML = GUIDE;
    let plan = buildPlan(profile, extras, swapped);

    function showMode(): void {
        req('#wp-modes', view).innerHTML = Object.entries(MODES)
            .map(
                ([id, label]) =>
                    `<button type="button" class="${id === mode ? 'active' : ''}" data-wp="mode:${id}" aria-pressed="${String(id === mode)}">${label}</button>`
            )
            .join('');
        req('#wp-strength', view).hidden = mode !== 'strength';
        const stretching = req('#wp-stretch', view);
        stretching.hidden = mode !== 'stretching';
        stretching.innerHTML = mode === 'stretching' ? renderStretching(stretchGoal) : '';
    }

    function render(): void {
        plan = buildPlan(profile, extras, swapped);
        setup.innerHTML = renderSetup(profile);
        planOut.innerHTML = renderPlan(plan, profile, weekday);
        tiers.innerHTML = renderTiers(profile, open, tabs);
    }

    // "toggle" does not bubble, so it is caught on the way down
    tiers.addEventListener(
        'toggle',
        e => {
            const card = e.target as HTMLDetailsElement;
            const key = card.dataset['key'];
            if (!key) return;
            if (card.open) open.add(key);
            else open.delete(key);
        },
        true
    );

    view.addEventListener('click', e => {
        const pressed = e.target as Element;
        // A link inside a card is followed, without also pressing the card
        const target = pressed.closest('a') ? null : pressed.closest<HTMLElement>('button, [data-wp]');
        if (!target) return;
        if (target.id === 'wp-copy') {
            copyText(asText(plan, profile), target);
            return;
        }
        const [kind, value = ''] = (target.dataset['wp'] ?? '').split(':');
        const flip = <T>(list: T[], item: T): T[] =>
            list.includes(item) ? list.filter(x => x !== item) : [...list, item];
        if (kind === 'mode' || kind === 'stretchgoal') {
            if (kind === 'mode') mode = value === 'stretching' ? 'stretching' : 'strength';
            else stretchGoal = value as StretchGoal;
            writeJson(VIEW_KEY, { mode, goal: stretchGoal });
            showMode();
            view.querySelector<HTMLElement>(`[data-wp="${kind}:${value}"]`)?.focus({ preventScroll: true });
            return;
        }
        if (kind === 'tab') {
            const [group = '', index] = value.split('/');
            tabs.set(group, Number(index));
            tiers.innerHTML = renderTiers(profile, open, tabs);
            view.querySelector<HTMLElement>(`[data-wp="${kind}:${value}"]`)?.focus({ preventScroll: true });
            return;
        }
        if (kind === 'swap') {
            if (!swapped.delete(value)) swapped.add(value);
            saveKeys(SWAPS_KEY, swapped);
            render();
            view.querySelector<HTMLElement>(`button[data-wp="${kind}:${value}"]`)?.focus({ preventScroll: true });
            return;
        }
        if (kind === 'extra') {
            if (!extras.delete(value)) extras.add(value);
            saveKeys(EXTRAS_KEY, extras);
            render();
            view.querySelector<HTMLElement>(`button[data-wp="${kind}:${value}"]`)?.focus({ preventScroll: true });
            return;
        }
        if (kind === 'weekday') {
            weekday = Number(value);
            planOut.innerHTML = renderPlan(plan, profile, weekday);
            view.querySelector<HTMLElement>(`[data-wp="${kind}:${value}"]`)?.focus({ preventScroll: true });
            return;
        }
        if (kind === 'preset') profile.equipment = [...(PRESETS[Number(value)]?.equipment ?? [])];
        else if (kind === 'equipment') profile.equipment = flip(profile.equipment, value as Equipment);
        else if (kind === 'skip') profile.skip = flip(profile.skip, value as Muscle);
        else if (kind === 'goal') profile.goal = value as Profile['goal'];
        else if (kind === 'level') profile.level = value as Profile['level'];
        else if (kind === 'style') profile.style = value as Profile['style'];
        else if (kind === 'order') profile.order = value as Profile['order'];
        else if (kind === 'volume') profile.volume = value as Profile['volume'];
        else if (kind === 'days')
            profile.days = value === 'auto' ? value : (DAYS.find(d => d === Number(value)) ?? profile.days);
        else return;
        writeJson(STORAGE_KEY, profile);
        render();
        // The chips were redrawn, so focus goes back to the one that was pressed
        view.querySelector<HTMLElement>(`[data-wp="${kind}:${value}"]`)?.focus({ preventScroll: true });
    });

    render();
    showMode();
    preloadPhotos();
}
