import type { ModuleCallbacks } from '../../types';
import { ITEM_TYPES, MAX_LEVEL, makeItem, type Item, type ItemType } from './logicGen';
import { getLogicGuideHtml } from './logicGuide';

type ModeId = 'daily' | 'matrices' | 'sprint' | 'practice';

interface Mode {
    label: string;
    desc: string;
    types: ItemType[];
    /** Questions in a run; the sprint ends on time instead. */
    count: number | null;
    perItemSec: number | null;
    totalSec: number | null;
}

const ALL_TYPES = ITEM_TYPES.map(t => t.id);

const MODES: Record<ModeId, Mode> = {
    daily: {
        label: 'Daily mix (10)',
        desc: 'Ten mixed questions, 60 seconds each. The level follows your answers.',
        types: ALL_TYPES,
        count: 10,
        perItemSec: 60,
        totalSec: null
    },
    matrices: {
        label: 'Adaptive matrices (20)',
        desc: 'Twenty matrices with up to 2 minutes each, the format of adaptive logic tests such as Alva Labs.',
        types: ['matrix'],
        count: 20,
        perItemSec: 120,
        totalSec: null
    },
    sprint: {
        label: 'Sprint (12 min)',
        desc: 'As many mixed questions as you can in 12 minutes, the pace of short tests such as Matrigma.',
        types: ALL_TYPES,
        count: null,
        perItemSec: null,
        totalSec: 12 * 60
    },
    practice: {
        label: 'Practice',
        desc: 'One type at a time, no clock, with the rule explained after every answer.',
        types: ALL_TYPES,
        count: null,
        perItemSec: null,
        totalSec: null
    }
};

interface Answer {
    item: Item;
    picked: number | null;
    sec: number;
}

const clock = (sec: number): string => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
const percent = (right: number, total: number): number => (total > 0 ? Math.round((right / total) * 100) : 0);

export function mountLogic(
    container: HTMLElement,
    guideMount: HTMLElement,
    callbacks: ModuleCallbacks
): {
    focusStart: () => void;
    start: () => void;
    isActive: () => boolean;
    handleKey: (key: string) => boolean;
    stop: () => void;
} {
    guideMount.innerHTML = getLogicGuideHtml();

    let modeId: ModeId = 'daily';
    let practiceType: ItemType = 'matrix';
    let running = false;
    let item: Item | null = null;
    /** True in practice, between answering and moving on. */
    let answered = false;
    let level = 1;
    let answers: Answer[] = [];
    let startedAt = 0;
    let itemAt = 0;
    let timer: number | undefined;

    container.innerHTML = `
        <div class="lg-shell">
            <div class="zm-toolbar">
                <div class="lg-mode-pills">
                    ${(Object.keys(MODES) as ModeId[])
                        .map(
                            id =>
                                `<button type="button" class="preset-chip-btn${id === modeId ? ' active' : ''}" data-lg-mode="${id}">${MODES[id].label}</button>`
                        )
                        .join('')}
                </div>
                <div class="zm-live-pb" data-lg="pb"></div>
            </div>

            <div class="lg-type-pills is-hidden" data-lg="types">
                ${ITEM_TYPES.map(t => `<button type="button" class="preset-chip-btn${t.id === practiceType ? ' active' : ''}" data-lg-type="${t.id}">${t.label}</button>`).join('')}
            </div>

            <div class="zm-hud-bar">
                <div class="zm-hud-stat"><span class="zm-hud-k">QUESTION</span><span class="zm-hud-v font-mono" data-lg="number">--</span></div>
                <div class="zm-hud-stat"><span class="zm-hud-k">TIME</span><span class="zm-hud-v font-mono" data-lg="time">--</span></div>
                <div class="zm-hud-stat"><span class="zm-hud-k">LEVEL</span><span class="zm-hud-v font-mono" data-lg="level">--</span></div>
                <div class="zm-hud-stat"><span class="zm-hud-k">ANSWERED</span><span class="zm-hud-v font-mono" data-lg="done">0</span></div>
            </div>

            <div class="lg-arena">
                <div class="lg-idle" data-lg="idle">
                    <p class="zm-idle-copy" data-lg="desc"></p>
                    <p class="lg-weak font-mono" data-lg="weak"></p>
                    <button type="button" class="btn-action-primary" id="lg-start-btn">Start</button>
                </div>

                <div class="lg-play is-hidden" data-lg="play">
                    <p class="lg-question" data-lg="question"></p>
                    <div class="lg-body" data-lg="body"></div>
                    <div class="lg-options" data-lg="options"></div>
                    <p class="lg-why is-hidden" data-lg="why" role="status"></p>
                    <div class="lg-footer">
                        <button type="button" class="btn-action-pill highlight is-hidden" data-lg="next">Next (Enter)</button>
                        <button type="button" class="btn-action-pill" data-lg="abort">Stop (Esc)</button>
                    </div>
                </div>
            </div>

            <div class="zm-results-panel is-hidden" data-lg="results"></div>
        </div>
    `;

    const part = (name: string): HTMLElement => container.querySelector(`[data-lg="${name}"]`) as HTMLElement;
    const startBtn = container.querySelector('#lg-start-btn') as HTMLButtonElement;

    const setText = (name: string, value: string): void => {
        part(name).textContent = value;
    };
    const show = (name: string, visible: boolean): void => {
        part(name).classList.toggle('is-hidden', !visible);
    };

    function syncIdle(): void {
        const { pbs } = callbacks.getState();
        const mode = MODES[modeId];
        const best = pbs.logicBest[modeId] ?? 0;
        setText('pb', modeId === 'practice' ? '' : `Best Score: ${best > 0 ? String(best) : '--'}`);
        setText('desc', mode.desc);
        const weakest = ITEM_TYPES.map(t => ({ t, s: pbs.logicStats[t.id] }))
            .filter(x => x.s && x.s[1] >= 5)
            .map(x => ({ label: x.t.label, pct: percent(x.s?.[0] ?? 0, x.s?.[1] ?? 0) }))
            .sort((a, b) => a.pct - b.pct)[0];
        setText('weak', weakest ? `Weakest so far: ${weakest.label} (${String(weakest.pct)}% correct)` : '');
        show('types', modeId === 'practice');
    }

    function syncHud(): void {
        const mode = MODES[modeId];
        const now = performance.now();
        let time = '--';
        if (running && mode.totalSec !== null) {
            time = clock(Math.max(0, Math.ceil(mode.totalSec - (now - startedAt) / 1000)));
        } else if (running && mode.perItemSec !== null) {
            time = clock(Math.max(0, Math.ceil(mode.perItemSec - (now - itemAt) / 1000)));
        }
        setText('time', time);
        setText(
            'number',
            running
                ? `${String(answers.length + (answered ? 0 : 1))}${mode.count ? ` / ${String(mode.count)}` : ''}`
                : '--'
        );
        setText('level', running ? `${String(item?.level ?? level)} / ${String(MAX_LEVEL)}` : '--');
        setText('done', String(answers.length));
    }

    function nextItem(): void {
        answered = false;
        // Types take turns, so a mixed run always covers all of them
        const types = MODES[modeId].types;
        const type = modeId === 'practice' ? practiceType : (types[answers.length % types.length] as ItemType);
        item = makeItem(type, level);
        itemAt = performance.now();

        setText('question', item.question);
        part('body').innerHTML = item.body;
        const options = part('options');
        options.dataset['type'] = item.type;
        options.innerHTML = item.options
            .map(
                (o, i) =>
                    `<button type="button" class="lg-option" data-lg-option="${i}"><kbd>${i + 1}</kbd><span>${o}</span></button>`
            )
            .join('');
        show('why', false);
        show('next', false);
        syncHud();
    }

    function answer(picked: number | null): void {
        if (!running || answered || !item) return;
        const current = item;
        const correct = picked === current.answer;
        answers.push({ item: current, picked, sec: Math.round((performance.now() - itemAt) / 1000) });

        const state = callbacks.getState();
        const [right, total] = state.pbs.logicStats[current.type] ?? [0, 0];
        state.pbs.logicStats[current.type] = [right + (correct ? 1 : 0), total + 1];
        level = Math.min(MAX_LEVEL, Math.max(1, level + (correct ? 1 : -1)));
        state.pbs.logicLevel = level;
        callbacks.persist();

        const mode = MODES[modeId];
        if (modeId === 'practice') {
            answered = true;
            part('options')
                .querySelectorAll<HTMLButtonElement>('button')
                .forEach((btn, i) => {
                    btn.disabled = true;
                    btn.classList.toggle('is-right', i === current.answer);
                    btn.classList.toggle('is-wrong', i === picked && !correct);
                });
            setText('why', `${correct ? '✓ Correct.' : '✕ Not quite.'} ${current.why}`);
            show('why', true);
            show('next', true);
            syncHud();
        } else if (mode.count !== null && answers.length >= mode.count) {
            finish();
        } else {
            nextItem();
        }
    }

    function review(): string {
        return answers
            .map((a, i) => {
                const ok = a.picked === a.item.answer;
                const yours =
                    a.picked === null
                        ? '<em>No answer</em>'
                        : `<div class="lg-chip">${a.item.options[a.picked] ?? ''}</div>`;
                const type = ITEM_TYPES.find(t => t.id === a.item.type)?.label ?? '';
                return `
                    <details class="lg-review${ok ? ' is-right' : ' is-wrong'}">
                        <summary>${ok ? '✓' : '✕'} ${i + 1}. ${type} · level ${a.item.level} · ${a.sec}s</summary>
                        <p class="lg-question">${a.item.question}</p>
                        <div class="lg-body">${a.item.body}</div>
                        <div class="lg-compare">
                            <div><span class="zm-hud-k">YOUR ANSWER</span>${yours}</div>
                            <div><span class="zm-hud-k">CORRECT</span><div class="lg-chip">${a.item.options[a.item.answer] ?? ''}</div></div>
                        </div>
                        <p class="lg-why">${a.item.why}</p>
                    </details>`;
            })
            .join('');
    }

    function finish(): void {
        const mode = MODES[modeId];
        const finishedMode = modeId;
        running = false;
        window.clearInterval(timer);
        show('play', false);
        show('idle', true);

        const right = answers.filter(a => a.picked === a.item.answer);
        // Harder questions are worth more
        const score = right.reduce((sum, a) => sum + a.item.level, 0);
        const accuracy = percent(right.length, answers.length);
        const avg = answers.length ? Math.round(answers.reduce((s, a) => s + a.sec, 0) / answers.length) : 0;
        const top = right.reduce((max, a) => Math.max(max, a.item.level), 0);

        const state = callbacks.getState();
        const isNewPb = finishedMode !== 'practice' && score > (state.pbs.logicBest[finishedMode] ?? 0);
        if (isNewPb) {
            state.pbs.logicBest[finishedMode] = score;
            callbacks.persist();
        }

        const results = part('results');
        results.innerHTML = `
            <div class="zm-results-header">
                <strong>${right.length} of ${answers.length} correct</strong>
                ${isNewPb ? '<span class="pill-badge is-complete">★ NEW PERSONAL BEST</span>' : ''}
            </div>
            <div class="zm-stats-quad">
                <div class="zm-stat-box"><span class="zm-hud-k">SCORE</span><strong class="font-mono">${score}</strong></div>
                <div class="zm-stat-box"><span class="zm-hud-k">ACCURACY</span><strong class="font-mono">${accuracy}%</strong></div>
                <div class="zm-stat-box"><span class="zm-hud-k">AVG TIME</span><strong class="font-mono">${avg}s</strong></div>
                <div class="zm-stat-box"><span class="zm-hud-k">HARDEST SOLVED</span><strong class="font-mono">${top || '--'}</strong></div>
            </div>
            ${review()}`;
        show('results', true);
        syncIdle();
        syncHud();

        // Practice is for learning, so it does not tick off the daily circuit
        if (finishedMode !== 'practice' && (mode.count === null || answers.length >= mode.count)) {
            callbacks.onModuleComplete('logic', score, `${String(score)} pts (${String(accuracy)}%)`, isNewPb);
        }
    }

    /** Stopping a test throws the run away; stopping practice shows what was answered. */
    function abort(): void {
        if (!running) return;
        if (modeId === 'practice' && answers.length > 0) {
            finish();
            return;
        }
        running = false;
        window.clearInterval(timer);
        show('play', false);
        show('idle', true);
        syncHud();
    }

    function startSession(): void {
        startBtn.blur();
        window.clearInterval(timer);
        running = true;
        answers = [];
        level = callbacks.getState().pbs.logicLevel;
        startedAt = performance.now();
        show('results', false);
        show('idle', false);
        show('play', true);
        callbacks.onModuleStart('logic');
        nextItem();

        timer = window.setInterval(() => {
            const mode = MODES[modeId];
            const now = performance.now();
            if (mode.totalSec !== null && now - startedAt >= mode.totalSec * 1000) finish();
            else if (mode.perItemSec !== null && now - itemAt >= mode.perItemSec * 1000) answer(null);
            else syncHud();
        }, 250);
    }

    container.addEventListener('click', e => {
        const target = (e.target as Element).closest<HTMLElement>('button');
        if (!target) return;
        const mode = target.dataset['lgMode'] as ModeId | undefined;
        const type = target.dataset['lgType'] as ItemType | undefined;
        const option = target.dataset['lgOption'];
        if (mode || type) {
            abort();
            if (mode) modeId = mode;
            if (type) practiceType = type;
            container.querySelectorAll<HTMLElement>('[data-lg-mode]').forEach(b => {
                b.classList.toggle('active', b.dataset['lgMode'] === modeId);
            });
            container.querySelectorAll<HTMLElement>('[data-lg-type]').forEach(b => {
                b.classList.toggle('active', b.dataset['lgType'] === practiceType);
            });
            show('results', false);
            syncIdle();
        } else if (option !== undefined) answer(Number(option));
        else if (target === startBtn) startSession();
        else if (target.dataset['lg'] === 'next') nextItem();
        else if (target.dataset['lg'] === 'abort') abort();
    });

    syncIdle();
    syncHud();

    return {
        focusStart: (): void => {
            startBtn.focus({ preventScroll: true });
        },
        start: (): void => {
            if (!running) startSession();
        },
        isActive: (): boolean => running,
        handleKey: (key: string): boolean => {
            if (!running) return false;
            if (key === 'Escape') {
                abort();
                return true;
            }
            if (key === 'Enter' && answered) {
                nextItem();
                return true;
            }
            const index = Number(key) - 1;
            if (Number.isInteger(index) && index >= 0 && index < (item?.options.length ?? 0)) {
                answer(index);
                return true;
            }
            return false;
        },
        stop: abort
    };
}
