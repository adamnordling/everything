import { copyText, debounce, el, req } from '../../core/dom';
import type { RegexAnswer, RegexJob } from './regexWorker';

const TIMEOUT_MS = 1500;
const EXAMPLES: Record<string, [string, string]> = {
    Email: ['[\\w.+-]+@[\\w-]+\\.[\\w.]+', 'Write to anna@example.com or bo.berg@test.se today.'],
    Date: ['(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})', 'Start 2026-01-15, deadline 2026-03-01.'],
    URL: ['https?://[^\\s"<>]+', 'Docs at https://example.com/a?b=1 and http://test.se'],
    Number: ['-?\\d+(?:[.,]\\d+)?', '3 apples cost 24,50 kr, down -2.5']
};

export function initRegex(stage: HTMLElement): void {
    const pattern = req<HTMLInputElement>('#tt-re-pattern', stage);
    const text = req<HTMLTextAreaElement>('#tt-re-text', stage);
    const replacement = req<HTMLInputElement>('#tt-re-replace', stage);
    const flags = [...stage.querySelectorAll<HTMLInputElement>('[data-flag]')];
    const summary = req('#tt-re-summary', stage);
    const marked = req('#tt-re-marked', stage);
    const list = req('#tt-re-matches', stage);
    const replaced = req<HTMLTextAreaElement>('#tt-re-out', stage);
    /** Kept between runs, and replaced only when it is stuck on a pattern or broken. */
    let worker: Worker | null = null;
    let isReady = false;
    let isBusy = false;
    /** The newest job, while the worker still loads. */
    let waiting: RegexJob | null = null;
    let timer = 0;

    const stop = (): void => {
        window.clearTimeout(timer);
        worker?.terminate();
        worker = null;
        isReady = false;
        isBusy = false;
        waiting = null;
    };

    const clear = (message: string): void => {
        summary.textContent = message;
        marked.textContent = text.value;
        list.replaceChildren();
        replaced.value = '';
    };

    const show = (answer: RegexAnswer): void => {
        if ('error' in answer) {
            clear(answer.error);
            return;
        }
        const { matches, total } = answer;
        summary.textContent = `${total} MATCH${total === 1 ? '' : 'ES'}${total > matches.length ? ` (SHOWING ${matches.length})` : ''}`;
        replaced.value = answer.replaced;

        const parts: Array<Node | string> = [];
        let end = 0;
        for (const m of matches) {
            parts.push(text.value.slice(end, m.index), el('mark', m.value ? '' : 'is-empty', m.value));
            end = m.index + m.value.length;
        }
        marked.replaceChildren(...parts, text.value.slice(end));

        list.replaceChildren(
            ...matches.slice(0, 100).map((m, i) => {
                const row = el('div', 'tt-re-match');
                row.append(el('span', 'tt-muted', `${i + 1} · at ${m.index}`), el('code', '', m.value || '(empty)'));
                for (const [name, value] of m.groups) {
                    row.append(el('span', 'tt-re-group', `${name}: ${value ?? '—'}`));
                }
                return row;
            })
        );
    };

    const send = (to: Worker, job: RegexJob): void => {
        isBusy = true;
        timer = window.setTimeout(() => {
            stop();
            clear('Stopped: this pattern takes too long on this text (often nested repeats such as (a+)+).');
        }, TIMEOUT_MS);
        to.postMessage(job);
    };

    const start = (): Worker => {
        const started = new Worker(new URL('./regexWorker.ts', import.meta.url), { type: 'module' });
        started.onmessage = (event: MessageEvent<RegexAnswer | 'ready'>): void => {
            if (event.data === 'ready') {
                isReady = true;
                if (waiting) send(started, waiting);
                waiting = null;
                return;
            }
            window.clearTimeout(timer);
            isBusy = false;
            show(event.data);
        };
        started.onerror = (): void => {
            stop();
            clear('The pattern checker could not run. Check your connection and try again.');
        };
        return started;
    };

    const run = (): void => {
        // Still on an older pattern, whose answer is no longer wanted
        if (isBusy) stop();
        waiting = null;
        if (!pattern.value) {
            clear('TYPE A PATTERN');
            return;
        }
        const job: RegexJob = {
            pattern: pattern.value,
            flags: flags
                .filter(f => f.checked)
                .map(f => f.dataset['flag'])
                .join(''),
            text: text.value,
            replacement: replacement.value
        };
        worker ??= start();
        if (isReady) send(worker, job);
        else waiting = job;
    };

    const soon = debounce(run, 150);
    [pattern, text, replacement].forEach(field => {
        field.addEventListener('input', soon);
    });
    flags.forEach(flag => {
        flag.addEventListener('change', run);
    });

    const copy = req('#tt-re-copy', stage);
    copy.addEventListener('click', () => {
        copyText(replaced.value, copy);
    });

    const examples = req('#tt-re-examples', stage);
    for (const [name, [source, sample]] of Object.entries(EXAMPLES)) {
        const chip = el('button', 'btn-action-pill', name);
        chip.type = 'button';
        chip.addEventListener('click', () => {
            pattern.value = source;
            text.value = sample;
            run();
        });
        examples.append(chip);
    }
    run();
}
