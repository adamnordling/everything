/** Official places to watch, where there is more than the league's own single link. Rights differ by country. */
import type { Link } from './data';

const link = (label: string, url: string): Link => ({ label, url });

export const WATCH: Partial<Record<string, Link[]>> = {
    'lol-latest': [
        link('Twitch', 'https://www.twitch.tv/riotgames'),
        link('YouTube', 'https://www.youtube.com/@lolesports'),
        link('LoL Esports', 'https://lolesports.com')
    ],
    lec: [link('Twitch', 'https://www.twitch.tv/lec'), link('YouTube', 'https://www.youtube.com/@LEC')],
    lck: [link('Twitch', 'https://www.twitch.tv/lck'), link('YouTube', 'https://www.youtube.com/@LCK')],
    lpl: [link('Twitch', 'https://www.twitch.tv/lpl')],
    lcs: [link('Twitch', 'https://www.twitch.tv/lcs'), link('YouTube', 'https://www.youtube.com/@LCS')],
    'first-stand': [
        link('Twitch', 'https://www.twitch.tv/riotgames'),
        link('YouTube', 'https://www.youtube.com/@lolesports'),
        link('LoL Esports', 'https://lolesports.com')
    ],
    msi: [
        link('Twitch', 'https://www.twitch.tv/riotgames'),
        link('YouTube', 'https://www.youtube.com/@lolesports'),
        link('LoL Esports', 'https://lolesports.com')
    ],
    worlds: [
        link('Twitch', 'https://www.twitch.tv/riotgames'),
        link('YouTube', 'https://www.youtube.com/@lolesports'),
        link('LoL Esports', 'https://lolesports.com')
    ],
    ewc: [link('Esports World Cup', 'https://esportsworldcup.com'), link('Twitch', 'https://www.twitch.tv/riotgames')],
    'dota-pro': [
        link('Twitch', 'https://www.twitch.tv/directory/category/dota-2'),
        link('YouTube', 'https://www.youtube.com/@dota2')
    ],
    pl: [link('Where to watch', 'https://www.premierleague.com/broadcast-schedules')],
    ucl: [link('UEFA.tv', 'https://www.uefa.tv')],
    uel: [link('UEFA.tv', 'https://www.uefa.tv')],
    shl: [link('TV4 Play', 'https://www.tv4play.se'), link('SHL', 'https://www.shl.se')],
    nba: [link('NBA League Pass', 'https://www.nba.com/watch')],
    nfl: [link('Ways to watch', 'https://www.nfl.com/ways-to-watch')],
    mlb: [link('MLB.TV', 'https://www.mlb.com/tv')],
    f1: [link('F1 TV', 'https://f1tv.formula1.com'), link('Formula 1', 'https://www.formula1.com')],
    ufc: [link('UFC Fight Pass', 'https://ufcfightpass.com'), link('UFC events', 'https://www.ufc.com/events')],
    athletics: [
        link('World Athletics', 'https://worldathletics.org'),
        link('YouTube', 'https://www.youtube.com/@WorldAthletics')
    ],
    'cs-majors': [link('Twitch', 'https://www.twitch.tv/directory/category/counter-strike')],
    iem: [
        link('ESL on Twitch', 'https://www.twitch.tv/eslcs'),
        link('ESL on YouTube', 'https://www.youtube.com/@ESLCS')
    ],
    epl: [link('ESL on Twitch', 'https://www.twitch.tv/eslcs')],
    blast: [link('BLAST on Twitch', 'https://www.twitch.tv/blastpremier'), link('BLAST', 'https://blast.tv')]
};
