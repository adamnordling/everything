// Small line drawings for the menus. Drawn for this site: no league's own logo is used.

const circle = (x: number, y: number, r: number): string =>
    `M${String(x - r)} ${String(y)}a${String(r)} ${String(r)} 0 1 0 ${String(2 * r)} 0a${String(r)} ${String(r)} 0 1 0 ${String(-2 * r)} 0`;

const SHAPES = {
    // Sports
    lol: 'M14 4h6v6L10 20l-6-6zM6 12l6 6M4 20l3-3',
    cs: `${circle(12, 12, 7)}M12 2v6M12 16v6M2 12h6M16 12h6`,
    dota: 'M4 4h16v16H4zM4 4l16 16M14 7h3v3M7 14v3h3',
    football: `${circle(12, 12, 9)}M12 8l4 3-1.5 4.5h-5L8 11zM12 8V3M16 11l4.5-1.5M14.5 15.5l2.5 4M9.5 15.5L7 19.500M8 11L3.500 9.500`,
    hockey: 'M6 3l7 13q1 2 3 2h5v3h-6q-3 0-4.500-3L4 4zM3 19h6v2H3z',
    basketball: `${circle(12, 12, 9)}M3 12h18M12 3v18M5.600 5.600q6.400 6.400 0 12.800M18.400 5.600q-6.400 6.400 0 12.800`,
    baseball: `${circle(12, 12, 9)}M7 5q5 7 0 14M17 5q-5 7 0 14`,
    american: 'M4 20C3 11 11 3 20 4c1 9-7 17-16 16zM9 15l6-6M10 12l2 2M12 10l2 2',
    ufc: 'M8 3h8l5 5v8l-5 5H8l-5-5V8zM8 12h8',
    f1: 'M5 21V4h14v10H5M10 4v10M14 4v10M5 9h14',
    tennis: `${circle(14, 9, 6)}M9.800 13.200L3 21M14 3v12M8 9h12`,
    golf: 'M9 17V3l9 4-9 4M4 20q8-6 16 0z',
    champs: 'M8 3h8v6a4 4 0 0 1-8 0zM8 5H4q0 5 4 5M16 5h4q0 5-4 5M12 13v5M8 21h8M9 21l1-3h4l1 3',

    // Leagues
    latest: `${circle(12, 12, 9)}M12 7v5l4 2`,
    league: 'M12 3l8 3v6q0 6-8 9-8-3-8-9V6z',
    star: 'M12 3l2.700 5.800 6.300.700-4.700 4.300 1.300 6.200L12 16.800 6.400 20l1.300-6.200L3 9.500l6.300-.700z',
    globe: `${circle(12, 12, 9)}M3 12h18M12 3q-8 9 0 18M12 3q8 9 0 18`,
    ranking: 'M4 21v-7h4v7M10 21V4h4v17M16 21V10h4v11M3 21h18',
    medal: `${circle(12, 15, 6)}M8.500 10L5 3h5l2 5M15.500 10L19 3h-5l-2 5M12 13v4`,
    crown: 'M4 18L3 7l5 4 4-7 4 7 5-4-1 11zM5 21h14',
    bolt: 'M13 2L4 14h7l-1 8 10-13h-7z',
    flame: 'M12 3q1 4 4 6t3 6a7 7 0 0 1-14 0q0-4 3-6 0 3 2 3 0-5 2-9z',
    snow: 'M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17M9 3l3 3 3-3M9 21l3-3 3 3',
    runner: `${circle(15, 4, 2)}M6 11l4-3 4 1 2 4 4 1M13 10l-3 6 4 3-1 3M10 16l-3 2H3`
} as const;

export type Icon = keyof typeof SHAPES;

/** Leagues not listed here are ordinary national leagues and get the shield. */
const LEAGUE_ICONS: Partial<Record<string, Icon>> = {
    lec: 'star',
    lck: 'crown',
    lpl: 'flame',
    lcs: 'bolt',
    'first-stand': 'bolt',
    msi: 'globe',
    ewc: 'champs',
    worlds: 'champs',
    ucl: 'star',
    uel: 'globe',
    dfb: 'champs',
    wm: 'globe',
    'cs-ranking': 'ranking',
    'cs-majors': 'champs',
    iem: 'globe',
    epl: 'star',
    blast: 'flame',
    atp: 'tennis',
    wta: 'tennis',
    pga: 'golf',
    f1: 'f1',
    ufc: 'ufc',
    olympics: 'snow',
    athletics: 'runner',
    iihf: 'hockey'
};

export const leagueIcon = (id: string): Icon =>
    id.endsWith('-latest') || id === 'dota-pro' ? 'latest' : (LEAGUE_ICONS[id] ?? 'league');

/** Decoration only: the button's text already names it. */
export function iconSvg(name: Icon): SVGSVGElement {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'spe-icon');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', SHAPES[name]);
    svg.append(path);
    return svg;
}
