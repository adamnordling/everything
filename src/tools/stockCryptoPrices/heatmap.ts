import { el } from '../../core/dom';
import type { Asset } from './data';

/** Pegged to a currency, so they would only be grey boxes. */
const STABLE = new Set('USDT USDC USDS USDE DAI USD1 PYUSD FDUSD TUSD USDD USDG USDY USYC RLUSD BUIDL'.split(' '));
const TILES = 24;
/** Well below 1, so that the largest does not leave the rest too small to read. */
const DAMPING = 0.4;

interface Item {
    asset: Asset;
    weight: number;
}

interface Box {
    x: number;
    y: number;
    w: number;
    h: number;
}

/** Splits the list into two halves of similar weight, cuts the box across its longer side and repeats. */
function layout(items: Item[], box: Box, place: (asset: Asset, box: Box) => void): void {
    if (items.length < 2) {
        if (items.length) place((items[0] as Item).asset, box);
        return;
    }
    const total = items.reduce((sum, i) => sum + i.weight, 0);
    let split = 1;
    let first = (items[0] as Item).weight;
    while (split < items.length - 1 && first + (items[split] as Item).weight / 2 < total / 2)
        first += (items[split++] as Item).weight;

    const share = first / total;
    const wide = box.w >= box.h;
    const a = wide ? { ...box, w: box.w * share } : { ...box, h: box.h * share };
    const b = wide ? { ...box, x: box.x + a.w, w: box.w - a.w } : { ...box, y: box.y + a.h, h: box.h - a.h };
    layout(items.slice(0, split), a, place);
    layout(items.slice(split), b, place);
}

function logo(url: string): HTMLImageElement {
    const image = el('img');
    image.src = url;
    image.alt = '';
    image.referrerPolicy = 'no-referrer';
    // A missing logo leaves the ticker, which says the same thing
    image.addEventListener('error', () => {
        image.remove();
    });
    return image;
}

/**
 * Draws the largest of `assets` into `into`, which must already be visible so that it has a size.
 * A tile shows as much as fits: logo, ticker and change first, then price and full name.
 */
export function renderHeatmap(
    into: HTMLElement,
    assets: Asset[],
    price: (value: number) => string,
    onPick: (id: string) => void
): void {
    // A fund or an unlisted size counts as a middle-sized one rather than vanishing
    const caps = assets.flatMap(a => a.cap ?? []).sort((a, b) => a - b);
    const typical = caps[Math.floor(caps.length / 2)] ?? 1;
    const items = assets
        .filter(a => !STABLE.has(a.symbol))
        .sort((a, b) => (b.cap ?? 0) - (a.cap ?? 0))
        .slice(0, TILES)
        .map(asset => ({ asset, weight: (asset.cap ?? typical) ** DAMPING }));
    const { clientWidth: width, clientHeight: height } = into;
    // Switched to another tool meanwhile: there is nothing to lay out in
    if (!width || !height) return;
    const tiles: HTMLElement[] = [];

    layout(items, { x: 0, y: 0, w: width, h: height }, (a, box) => {
        const tile = el('button', 'scp-tile');
        tile.type = 'button';
        const move = `${a.day >= 0 ? '▲' : '▼'} ${Math.abs(a.day).toFixed(2)}%`;
        const full = `${a.symbol} (${a.name}), ${price(a.price)}, ${move}`;
        tile.setAttribute('aria-label', full);
        tile.title = full;
        // Stronger colour for a larger move, topping out at 6%
        const strength = Math.round(14 + (Math.min(Math.abs(a.day), 6) / 6) * 56);
        const colour = a.day >= 0 ? 'var(--accent-mint)' : 'var(--accent-rose)';
        tile.style.cssText = `left:${(box.x / width) * 100}%;top:${(box.y / height) * 100}%;width:${(box.w / width) * 100}%;height:${(box.h / height) * 100}%;background-color:color-mix(in srgb, ${colour} ${strength}%, transparent)`;

        const roomy = box.w >= 90 && box.h >= 100;
        if (box.w >= 40 && box.h >= 58 && a.logo) tile.append(logo(a.logo));
        if (box.w >= 36 && box.h >= 18) tile.append(el('strong', undefined, a.symbol));
        if (roomy) tile.append(el('small', undefined, a.name), el('span', undefined, price(a.price)));
        if (box.w >= 48 && box.h >= 34) tile.append(el('span', undefined, move));
        if (box.w >= 160 && box.h >= 150) tile.classList.add('is-large');
        tile.addEventListener('click', () => {
            onPick(a.id);
        });
        tiles.push(tile);
    });
    into.replaceChildren(...tiles);
}
