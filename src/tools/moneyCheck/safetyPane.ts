import { el, req } from '../../core/dom';
import { faq, numbered } from './earnPane';
import { AKASSA, COVER, FUNDS_BY_WORK, LOST_JOB } from './safety';

export function initSafety(root: HTMLElement): void {
    const pane = req('[data-pane="safety"]', root);
    req('#mc-akassa', pane).replaceChildren(...AKASSA.map(faq));
    req('#mc-lostjob', pane).replaceChildren(numbered(LOST_JOB));
    req('#mc-cover', pane).replaceChildren(...COVER.map(faq));

    const work = req<HTMLSelectElement>('#mc-work', pane);
    work.replaceChildren(...FUNDS_BY_WORK.map(({ work: label, fund }) => new Option(label, fund)));
    const pick = req('#mc-fund', pane);
    const show = (): void => {
        pick.replaceChildren('Usually: ', el('strong', undefined, work.value));
    };
    work.addEventListener('change', show);
    show();
}
