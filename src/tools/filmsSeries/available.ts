/**
 * Where a title can be watched, from Stremio's WatchHub: JustWatch's data, for the country the visitor is in. It lags
 * behind, so that it has nothing on a title does not mean that no service has it. JustWatch's own API does not let
 * other sites read it.
 */

import type { Type } from './catalog';

export interface Offer {
    name: string;
    /** Such as "Subscription" or "Rent, Buy". */
    how: string;
    url: string;
    /** Null for a service without a known icon. */
    icon: string | null;
    /** Part of a subscription or free, so nothing to pay for this title alone. */
    included: boolean;
}

/** Icons at images.justwatch.com, by the name of the service in lower case letters and digits. */
const ICONS: Record<string, string> = {
    amazonprimevideo: '322992749/s100/amazonprimevideo',
    amazonvideo: '340823436/s100/amazon',
    appletv: '357333613/s100/appletvplus',
    appletvstore: '338253243/s100/itunes',
    blockbuster: '200635226/s100/blockbuster',
    britbox: '340824362/s100/britbox',
    cineasterna: '316668850/s100/cineasterna',
    crunchyroll: '324213205/s100/crunchyroll',
    curiositystream: '48600036/s100/curiositystream',
    disneyplus: '313118777/s100/disneyplus',
    drakenfilm: '354908218/s100/drakenfilms',
    hayu: '301318462/s100/hayu',
    hbomax: '332884837/s100/max',
    mubi: '164970114/s100/mubi',
    netflix: '207360008/s100/netflix',
    plex: '301832745/s100/plex',
    plutotv: '312204955/s100/plutotv',
    rakutentv: '128599720/s100/wuaki',
    sfanytime: '200839563/s100/sfanytime',
    skyshowtime: '330520548/s100/skyshowtime',
    svtplay: '208863379/s100/svtplay',
    tele2play: '356466423/s100/comhemplay',
    triartplay: '210188323/s100/triart',
    tv4play: '307401622/s100/tv4play',
    viaplay: '914018/s100/viaplay',
    youtubepremium: '70189310/s100/youtubered'
};

const CHANNEL = / (Amazon Channel|Kids)$/;

/** What is included first. A service that is also sold as a channel within Amazon, or for kids, is listed once. */
export function readOffers(data: unknown): Offer[] {
    const streams = (data as { streams?: unknown } | null)?.streams;
    const offers = new Map<string, Offer>();
    const entries = ((Array.isArray(streams) ? streams : []) as Array<Record<string, unknown> | null>)
        .flatMap(s => {
            const name = s?.['name'];
            const url = s?.['externalUrl'];
            if (typeof name !== 'string' || typeof url !== 'string' || !url.startsWith('https://')) return [];
            return [{ name, url, how: typeof s?.['title'] === 'string' ? s['title'] : '' }];
        })
        .sort((a, b) => Number(CHANNEL.test(a.name)) - Number(CHANNEL.test(b.name)));
    for (const { name, url, how } of entries) {
        const key = name
            .replace(CHANNEL, '')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '');
        if (offers.has(key)) continue;
        const icon = ICONS[key];
        offers.set(key, {
            name,
            how,
            url,
            icon: icon ? `https://images.justwatch.com/icon/${icon}.webp` : null,
            included: /subscription|free|ads/i.test(how)
        });
    }
    return [...offers.values()].sort((a, b) => Number(b.included) - Number(a.included));
}

const known = new Map<string, Promise<Offer[]>>();

async function ask(type: Type, id: string): Promise<Offer[]> {
    const response = await fetch(`https://watchhub.strem.io/stream/${type}/${id}.json`, {
        signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error(`${response.status}`);
    return readOffers(await response.json());
}

/** Asked once per title and visit; one that failed can be asked for again. */
export function fetchOffers(type: Type, id: string): Promise<Offer[]> {
    const found = known.get(id);
    if (found) return found;
    const offers = ask(type, id);
    known.set(id, offers);
    offers.catch(() => known.delete(id));
    return offers;
}
