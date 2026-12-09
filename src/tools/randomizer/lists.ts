import { randInt, shuffle } from './rng';
import { sfx } from './sound';
import { button, confetti, el, stepper, wait } from './ui';

export function mountLists(host: HTMLElement): void {
    const input = el('div', 'rd-card rd-controls');
    const area = el('textarea', 'input-field rd-area');
    area.maxLength = 8000;
    area.spellcheck = false;
    area.placeholder = 'One name or option per line…';
    area.setAttribute('aria-label', 'List of names or options');
    area.value = 'Alex\nSam\nJordan\nTaylor\nRiley\nCasey';
    const info = el('p', 'rd-muted');
    const actions = el('div', 'rd-row');
    const pickCount = stepper(actions, 'Pick', 1, 20, 1, () => undefined);
    const teamCount = stepper(actions, 'Teams', 2, 10, 2, () => undefined);
    const buttons = el('div', 'rd-row');
    input.append(el('span', 'rd-label-top', 'LIST'), area, info, actions, buttons);

    const out = el('div', 'rd-card rd-table rd-list-out');
    const stage = el('div', 'rd-pick-stage', 'Choose an action');
    const results = el('div', 'rd-list-results');
    out.append(stage, results);
    host.append(input, out);

    const items = (): string[] =>
        area.value
            .split(/\r?\n/)
            .map(s => s.trim())
            .filter(Boolean)
            .slice(0, 500);
    const update = (): void => {
        info.textContent = `${items().length} entr${items().length === 1 ? 'y' : 'ies'}`;
    };
    area.addEventListener('input', update);
    update();

    let busy = false;
    const guard = (min: number, fn: (list: string[]) => Promise<void> | void): (() => void) => (): void => {
        const list = items();
        if (busy || list.length < min) {
            stage.textContent = `Add at least ${min} ${min === 1 ? 'entry' : 'entries'} first.`;
            return;
        }
        busy = true;
        sfx.prime();
        void Promise.resolve(fn(list)).finally(() => {
            busy = false;
        });
    };

    const chips = (names: string[], numbered = false): HTMLElement[] =>
        names.map((n, i) => el('span', 'rd-name', numbered ? `${i + 1}. ${n}` : n));

    const pick = guard(1, async list => {
        results.replaceChildren();
        const n = Math.min(pickCount.get(), list.length);
        // Roulette: fast cycling that slows down before settling on the real result.
        const chosen = shuffle(list).slice(0, n);
        for (let step = 0; step < 22; step++) {
            stage.textContent = list[randInt(list.length)];
            stage.classList.add('is-cycling');
            sfx.tick();
            await wait(40 + step * step * 1.1);
        }
        stage.classList.remove('is-cycling');
        stage.textContent = n === 1 ? chosen[0] : `${n} picked`;
        results.replaceChildren(...chips(chosen));
        sfx.win();
        confetti(out);
    });

    const order = guard(2, list => {
        stage.textContent = 'Random order';
        results.replaceChildren(...chips(shuffle(list), true));
        sfx.click();
    });

    const teams = guard(2, list => {
        const k = Math.min(teamCount.get(), list.length);
        const mixed = shuffle(list);
        const groups: string[][] = Array.from({ length: k }, () => []);
        mixed.forEach((name, i) => groups[i % k].push(name));
        stage.textContent = `${k} teams`;
        results.replaceChildren(
            ...groups.map((g, i) => {
                const box = el('div', 'rd-team');
                box.append(el('strong', '', `Team ${i + 1}`), ...chips(g));
                return box;
            })
        );
        sfx.click();
    });

    buttons.append(button('Pick', 'btn-action-primary', pick), button('Random order', 'btn-action-pill', order), button('Make teams', 'btn-action-pill', teams));
}
