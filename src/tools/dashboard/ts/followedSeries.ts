/** The next episodes of the series followed in Films & Series, listed under the calendar. */

import { el, savesData } from '../../../core/dom';
import { bySoonest, nextOf, readFollowing, refreshFollowing, whenText } from '../../filmsSeries/following';

const SHOWN = 3;

function draw(box: HTMLElement): void {
    const now = Date.now();
    const rows = bySoonest(readFollowing(), now)
        .flatMap(series => {
            const next = nextOf(series, now);
            if (!next) return [];
            const row = el('a');
            row.href = '#films-series';
            row.append(
                el('span', 'cal-series-name', series.name),
                el('span', undefined, `${next.what} · ${whenText(next)}`)
            );
            return [row];
        })
        .slice(0, SHOWN);
    box.hidden = !rows.length;
    box.replaceChildren(el('span', undefined, 'Series you are watching'), ...rows);
}

/** Shows what is saved at once, and again when the catalogue has news. */
export async function showFollowedSeries(box: HTMLElement): Promise<void> {
    draw(box);
    if (!savesData() && (await refreshFollowing())) draw(box);
}
