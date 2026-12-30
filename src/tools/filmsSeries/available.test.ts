import { describe, expect, it } from 'vitest';
import { readOffers } from './available';

const stream = (name: string, title: string, externalUrl = 'https://example.com/'): Record<string, string> => ({
    name,
    title,
    externalUrl
});

describe('where to watch', () => {
    it('lists what is included first, and a service once', () => {
        const offers = readOffers({
            streams: [
                stream('Amazon Video', 'Rent, Buy'),
                stream('Sky Showtime Amazon Channel', 'Subscription'),
                stream('SkyShowtime', 'Subscription'),
                stream('Some New Service', 'Free')
            ]
        });
        expect(offers.map(o => [o.name, o.included])).toEqual([
            ['SkyShowtime', true],
            ['Some New Service', true],
            ['Amazon Video', false]
        ]);
        expect(offers.map(o => o.icon !== null)).toEqual([true, false, true]);
    });

    it('lets only https addresses through', () => {
        expect(readOffers({ streams: [stream('Netflix', 'Subscription', 'javascript:alert(1)'), null] })).toEqual([]);
        expect(readOffers(null)).toEqual([]);
    });
});
