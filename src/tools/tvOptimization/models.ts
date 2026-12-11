// TV and streaming box models, newest first. The software decides most of the menus, so each group names it.
import type { BrandId, PlatformId } from './data';

/** What a model has that changes the advice. */
export type Trait = 'oled' | 'lcd' | 'frame' | 'ambilight' | 'hfr' | 'old';

export interface Model {
    id: string;
    name: string;
    platform: PlatformId;
    traits: Trait[];
}

/** Software, model names separated by `|`, and what they share. */
type Group = [platform: PlatformId, names: string, traits?: Trait[]];

const slug = (name: string): string =>
    name
        .toLowerCase()
        .replace(/\+/g, ' plus')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/-$/, '');

const build = (...groups: Group[]): Model[] =>
    groups.flatMap(([platform, names, traits = []]) =>
        names.split('|').map(name => ({ id: slug(name), name, platform, traits }))
    );

export const MODELS: Record<BrandId, Model[]> = {
    samsung: build(
        ['tizen', 'S95H OLED|S90H OLED|S85H OLED', ['oled', 'hfr']],
        ['tizen', 'R95H Micro RGB|R85H Micro RGB|QN90H Neo QLED|QN80H Neo QLED', ['lcd', 'hfr']],
        ['tizen', 'S95F OLED|S90F OLED|S85F OLED', ['oled', 'hfr']],
        ['tizen', 'The Frame Pro|The Frame (2025)', ['lcd', 'frame', 'hfr']],
        ['tizen', 'QN900F 8K|QN90F|QN85F|QN70F', ['lcd', 'hfr']],
        ['tizen', 'Q8F|Q7F|U8000F Crystal UHD', ['lcd']],
        ['tizen', 'S95D OLED|S90D OLED|S85D OLED', ['oled', 'hfr']],
        ['tizen', 'QN90D|QN85D|Q80D', ['lcd', 'hfr']],
        ['tizen', 'Q60D|DU8000|DU7000', ['lcd']],
        ['tizen', 'S95C OLED|S90C OLED', ['oled', 'hfr']],
        ['tizen', 'QN90C|Q80C', ['lcd', 'hfr']],
        ['tizen', 'CU8000|CU7000', ['lcd']],
        ['tizen', 'QLED and Crystal UHD from 2021–22', ['lcd']],
        ['tizen', 'Samsung TV from 2020 or earlier', ['lcd', 'old']]
    ),
    lg: build(
        ['webos', 'OLED W6|OLED G6|OLED C6|OLED B6', ['oled', 'hfr']],
        ['webos', 'OLED M5|OLED G5|OLED C5|OLED B5', ['oled', 'hfr']],
        ['webos', 'QNED (2025–26)|UA / UT 4K', ['lcd']],
        ['webos', 'OLED G4|OLED C4|OLED B4', ['oled', 'hfr']],
        ['webos', 'OLED G3|OLED C3|OLED B3', ['oled', 'hfr']],
        ['webos', 'OLED G2|OLED C2|OLED A2|OLED CX / C1', ['oled']],
        ['webos', 'QNED / NanoCell (2021–24)', ['lcd']],
        ['webos', 'LG TV from 2020 or earlier', ['lcd', 'old']]
    ),
    sony: build(
        ['google', 'BRAVIA 9 II|BRAVIA 7 II|BRAVIA 3 II|BRAVIA 2 II', ['lcd']],
        ['google', 'BRAVIA 8 II|BRAVIA 8', ['oled', 'hfr']],
        ['google', 'BRAVIA 9|BRAVIA 7|BRAVIA 5', ['lcd', 'hfr']],
        ['google', 'BRAVIA 3', ['lcd']],
        ['google', 'A95L OLED|A80L OLED', ['oled', 'hfr']],
        ['google', 'X95L|X90L', ['lcd', 'hfr']],
        ['google', 'X85K|X80K|X75K', ['lcd']],
        ['google', 'A95K / A90J / A80J OLED', ['oled', 'hfr']],
        ['google', 'Android TV BRAVIA from 2020 or earlier', ['lcd', 'old']]
    ),
    tcl: build(
        ['google', 'RM9L RGB|QM8L|QM8K|QM7K|C8K|C7K', ['lcd', 'hfr']],
        ['google', 'QM6K|C6K|C855|C755', ['lcd', 'hfr']],
        ['google', 'P series / S5 (Google TV)', ['lcd']],
        ['roku', 'TCL Roku TV', ['lcd']],
        ['firetv', 'TCL Fire TV', ['lcd']],
        ['google', 'TCL Android TV from 2021 or earlier', ['lcd', 'old']]
    ),
    hisense: build(
        ['google', 'UR9 RGB (Google TV)|U8 series (Google TV)|U7 series (Google TV)', ['lcd', 'hfr']],
        ['vidaa', 'U8 / U7 / E7 (VIDAA)', ['lcd', 'hfr']],
        ['google', 'U6 series (Google TV)', ['lcd']],
        ['vidaa', 'A6 / A7 series (VIDAA)', ['lcd']],
        ['google', 'Laser TV (Google TV)', ['lcd']],
        ['vidaa', 'Laser TV (VIDAA)', ['lcd']],
        ['roku', 'Hisense Roku TV', ['lcd']],
        ['firetv', 'Hisense Fire TV', ['lcd']],
        ['vidaa', 'Hisense from 2021 or earlier', ['lcd', 'old']]
    ),
    philips: build(
        ['google', 'Ambilight OLED (OLED8–OLED9 series)', ['oled', 'ambilight', 'hfr']],
        ['google', 'The Xtra MiniLED (PML9 series)', ['lcd', 'ambilight', 'hfr']],
        ['google', 'The One (PUS8 series)', ['lcd', 'ambilight', 'hfr']],
        ['titan', 'PUS7 series on Titan OS', ['lcd', 'ambilight']],
        ['google', 'Philips Android TV from 2021 or earlier', ['lcd', 'ambilight', 'old']],
        ['other', 'Philips Saphi TV', ['lcd', 'old']]
    ),
    panasonic: build(
        ['firetv', 'Z95 OLED|Z90 OLED', ['oled', 'hfr']],
        ['firetv', 'W95 Mini LED', ['lcd', 'hfr']],
        ['google', 'Google TV LED models', ['lcd']],
        ['other', 'MZ2000 / MZ1500 OLED (My Home Screen)', ['oled', 'hfr']],
        ['other', 'Older VIERA (My Home Screen)', ['lcd', 'old']]
    ),
    sharp: build(
        ['google', 'AQUOS OLED (Google TV)', ['oled', 'hfr']],
        ['google', 'AQUOS 4K (Google TV)', ['lcd']],
        ['roku', 'Sharp Roku TV', ['lcd']],
        ['firetv', 'Sharp Fire TV', ['lcd']],
        ['google', 'Sharp Android TV from 2021 or earlier', ['lcd', 'old']]
    ),
    xiaomi: build(
        ['google', 'TV S Mini LED|TV S Pro Mini LED', ['lcd', 'hfr']],
        ['google', 'TV Max|TV A Pro|TV A', ['lcd']],
        ['google', 'TV Box S (3rd Gen)|TV Stick 4K', []],
        ['firetv', 'Xiaomi Fire TV', ['lcd']],
        ['google', 'Mi TV / Mi Box from 2021 or earlier', ['old']]
    ),
    vizio: build(
        ['smartcast', 'Quantum Pro / Mini LED', ['lcd', 'hfr']],
        ['smartcast', 'Quantum 4K|V-Series|D-Series', ['lcd']],
        ['smartcast', 'OLED (2020–21)', ['oled', 'old']],
        ['smartcast', 'Vizio from 2020 or earlier', ['lcd', 'old']]
    ),
    apple: build(
        ['tvos', 'Apple TV 4K (2026)', ['hfr']],
        ['tvos', 'Apple TV 4K (3rd gen, 2022)|Apple TV 4K (2nd gen, 2021)'],
        ['tvos', 'Apple TV 4K (1st gen)|Apple TV HD', ['old']]
    ),
    google: build(
        ['google', 'Google TV Streamer'],
        ['google', 'Chromecast with Google TV (4K)|Chromecast with Google TV (HD)'],
        ['google', 'onn. Google TV box'],
        ['other', 'Chromecast without a remote', ['old']]
    ),
    amazon: build(
        ['vega', 'Fire TV Stick HD (2026)|Fire TV Stick 4K Select'],
        ['firetv', 'Fire TV Stick 4K Max|Fire TV Stick 4K Plus|Fire TV Stick 4K|Fire TV Cube'],
        ['firetv', 'Fire TV Omni / 4-Series television', ['lcd']],
        ['firetv', 'Older Fire TV Stick or Lite', ['old']]
    ),
    roku: build(
        ['roku', 'Roku Ultra|Streaming Stick Plus|Streaming Stick 4K|Roku Express'],
        ['roku', 'Roku Pro Series TV|Roku Plus / Select Series TV', ['lcd']],
        ['roku', 'Older Roku player', ['old']]
    ),
    nvidia: build(
        ['google', 'Shield TV Pro (2019)|Shield TV (2019)'],
        ['google', 'Shield TV (2015–2017)', ['old']]
    )
};
