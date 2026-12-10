import { randInt, shuffle } from './rng';
import { sfx } from './sound';
import { button, confetti, el, stepper, wait } from './ui';

export function mountLists(host: HTMLElement): void {
    const input = el('div', 'rp-card rp-controls');
    const area = el('textarea', 'input-field rp-area');
    area.maxLength = 8000;
    area.spellcheck = false;
    area.placeholder = 'One name or option per line…';
    area.setAttribute('aria-label', 'List of names or options');
    area.value = 'Alex\nSam\nJordan\nTaylor\nRiley\nCasey';
    const info = el('p', 'rp-muted');
    const actions = el('div', 'rp-row');
    const pickCount = stepper(actions, 'Pick', 1, 20, 1, () => undefined);
    const teamCount = stepper(actions, 'Teams', 2, 10, 2, () => undefined);
    const buttons = el('div', 'rp-row');
    input.append(el('span', 'rp-label-top', 'LIST'), area, info, actions, buttons);

    const out = el('div', 'rp-card rp-table rp-list-out');
    const stage = el('div', 'rp-pick-stage', 'Choose an action');
    const results = el('div', 'rp-list-results');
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
    const guard =
        (min: number, fn: (list: string[]) => Promise<void> | void): (() => void) =>
        (): void => {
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
        names.map((n, i) => el('span', 'rp-name', numbered ? `${i + 1}. ${n}` : n));

    const pick = guard(1, async list => {
        results.replaceChildren();
        const n = Math.min(pickCount.get(), list.length);
        const chosen = shuffle(list).slice(0, n);
        // The roulette plays a pre-built sequence whose last frame is the real result, so nothing changes after it stops.
        const frames = 20;
        const distinct = new Set(list).size > 1;
        const seq: string[] = [];
        for (let i = 0; i < frames - 1; i++) {
            let next = list[randInt(list.length)] as string;
            if (distinct) while (next === seq.at(-1)) next = list[randInt(list.length)] as string;
            seq.push(next);
        }
        seq.push(chosen[0] as string);
        stage.classList.add('is-cycling');
        for (let i = 0; i < seq.length; i++) {
            stage.textContent = seq[i] as string;
            sfx.tick();
            await wait(35 + i * i * 0.9);
        }
        stage.classList.remove('is-cycling');
        if (n > 1) results.replaceChildren(...chips(chosen, true));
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
        mixed.forEach((name, i) => (groups[i % k] as string[]).push(name));
        stage.textContent = `${k} teams`;
        results.replaceChildren(
            ...groups.map((g, i) => {
                const box = el('div', 'rp-team');
                box.append(el('strong', '', `Team ${i + 1}`), ...chips(g));
                return box;
            })
        );
        sfx.click();
    });

    buttons.append(
        button('Pick', 'btn-action-primary', pick),
        button('Random order', 'btn-action-pill', order),
        button('Make teams', 'btn-action-pill', teams)
    );
}
