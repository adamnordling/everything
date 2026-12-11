// The TV makes and software the guide knows, and the apps worth removing or adding on each.

export type BrandId =
    | 'samsung'
    | 'lg'
    | 'sony'
    | 'tcl'
    | 'hisense'
    | 'philips'
    | 'panasonic'
    | 'sharp'
    | 'xiaomi'
    | 'vizio'
    | 'apple'
    | 'google'
    | 'amazon'
    | 'roku'
    | 'nvidia';

export type PlatformId =
    'tizen' | 'webos' | 'google' | 'firetv' | 'vega' | 'roku' | 'tvos' | 'vidaa' | 'titan' | 'smartcast' | 'other';

export const LEVELS = {
    settings: 'Remote only',
    computer: 'I can use a computer (ADB)'
} as const;

export interface Profile {
    brand: BrandId;
    level: keyof typeof LEVELS;
    /** An id from MODELS for the brand; empty when not sure. */
    model: string;
    /** Keys of the settings ticked off. */
    done: string[];
}

export const EMPTY_PROFILE: Profile = { brand: 'samsung', level: 'settings', model: '', done: [] };

export interface Brand {
    name: string;
    logo: [key: string, color: string];
    /** A streaming box or stick, which has no screen of its own. */
    box?: boolean;
    /** Used until a model is picked. */
    platform: PlatformId;
}

export const BRANDS: Record<BrandId, Brand> = {
    samsung: { name: 'Samsung', logo: ['samsung', '#4c7dff'], platform: 'tizen' },
    lg: { name: 'LG', logo: ['lg', '#e0457b'], platform: 'webos' },
    sony: { name: 'Sony', logo: ['sony', '#e6e8eb'], platform: 'google' },
    tcl: { name: 'TCL', logo: ['tv', '#ff4d5b'], platform: 'google' },
    hisense: { name: 'Hisense', logo: ['tv', '#2fc4b2'], platform: 'google' },
    philips: { name: 'Philips', logo: ['tv', '#4c9bff'], platform: 'google' },
    panasonic: { name: 'Panasonic', logo: ['panasonic', '#5c92fa'], platform: 'firetv' },
    sharp: { name: 'Sharp', logo: ['sharp', '#ff5a5f'], platform: 'google' },
    xiaomi: { name: 'Xiaomi', logo: ['xiaomi', '#ff6900'], platform: 'google' },
    vizio: { name: 'Vizio', logo: ['tv', '#f7a33b'], platform: 'smartcast' },
    apple: { name: 'Apple TV', logo: ['apple', '#d8dbe0'], box: true, platform: 'tvos' },
    google: { name: 'Chromecast / Google', logo: ['google', '#4285f4'], box: true, platform: 'google' },
    amazon: { name: 'Fire TV', logo: ['tv', '#ff9900'], box: true, platform: 'firetv' },
    roku: { name: 'Roku', logo: ['roku', '#9b6bff'], box: true, platform: 'roku' },
    nvidia: { name: 'Nvidia Shield', logo: ['nvidia', '#76b900'], box: true, platform: 'google' }
};

export type Removable = [name: string, why: string];

export interface Platform {
    name: string;
    /** Where DNS is set by hand; empty when it cannot be. */
    dns: string;
    /** How to delete an app with the remote. */
    remove: string;
    /** Preinstalled apps many people never open. */
    clutter: Removable[];
    /** Accepts ADB from a computer. */
    adb: boolean;
}

const STORES: Removable = ['Extra film and rental stores', 'Rakuten TV and the like, if you never rent there.'];
const PROMOS: Removable = ['Shopping and promo apps', 'Mostly adverts.'];
const GAMES: Removable = ['Preinstalled games', 'Take storage and show offers.'];
const TRIALS: Removable = ['Streaming apps you do not subscribe to', 'They keep updating and promoting.'];

export const PLATFORMS: Record<PlatformId, Platform> = {
    tizen: {
        name: 'Samsung Tizen',
        dns: 'Settings ➔ General ➔ Network ➔ Network Status ➔ IP Settings ➔ DNS ➔ Enter manually',
        remove: 'Apps ➔ the settings cog ➔ select the app ➔ Delete.',
        clutter: [TRIALS, STORES, PROMOS, GAMES, ['Samsung Health and fitness apps', 'Unless you train with the TV.']],
        adb: false
    },
    webos: {
        name: 'LG webOS',
        dns: 'Settings ➔ Network ➔ your connection ➔ Edit ➔ untick “Set automatically”',
        remove: 'Hold OK on the app tile on the home screen ➔ Delete.',
        clutter: [TRIALS, STORES, PROMOS, GAMES, ['LG Fitness and Sports Alert', 'Unless you use them.']],
        adb: false
    },
    google: {
        name: 'Google TV / Android TV',
        dns: 'Settings ➔ Network & internet ➔ your network ➔ IP settings ➔ Static ➔ DNS',
        remove: 'Settings ➔ Apps ➔ See all apps ➔ the app ➔ Uninstall, or Disable.',
        clutter: [TRIALS, STORES, GAMES, ['Maker’s demo, store and promo apps', 'Mostly adverts.']],
        adb: true
    },
    firetv: {
        name: 'Fire TV (Fire OS)',
        dns: 'Settings ➔ Network ➔ forget the network and rejoin with the advanced option',
        remove: 'Settings ➔ Applications ➔ Manage Installed Applications ➔ Uninstall.',
        clutter: [TRIALS, GAMES, ['Amazon Photos and Music', 'Unless you use them.']],
        adb: true
    },
    vega: {
        name: 'Fire TV (Vega OS)',
        dns: '',
        remove: 'Settings ➔ Applications ➔ the app ➔ Uninstall.',
        clutter: [TRIALS, GAMES],
        adb: false
    },
    roku: {
        name: 'Roku OS',
        dns: '',
        remove: 'Highlight the channel, press * and choose Remove channel.',
        clutter: [TRIALS, GAMES, PROMOS],
        adb: false
    },
    tvos: {
        name: 'tvOS',
        dns: 'Settings ➔ Network ➔ your network ➔ Configure DNS ➔ Manual',
        remove: 'Hold the clickpad on the app until it wiggles, then press Play/Pause ➔ Delete.',
        clutter: [TRIALS, GAMES],
        adb: false
    },
    vidaa: {
        name: 'VIDAA',
        dns: 'Settings ➔ Network ➔ network configuration ➔ manual IP',
        remove: 'Highlight the app in the app list ➔ options ➔ Remove.',
        clutter: [TRIALS, STORES, GAMES, PROMOS],
        adb: false
    },
    titan: {
        name: 'Titan OS',
        dns: 'Network settings ➔ manual IP configuration',
        remove: 'Highlight the app ➔ options ➔ Remove.',
        clutter: [TRIALS, STORES, GAMES],
        adb: false
    },
    smartcast: {
        name: 'VIZIO OS (SmartCast)',
        dns: 'Menu ➔ Network ➔ Manual Setup',
        remove: 'Apps are streamed, so remove them from your favourites row.',
        clutter: [TRIALS],
        adb: false
    },
    other: {
        name: 'Other TV software',
        dns: 'Network settings ➔ manual IP configuration, if offered',
        remove: 'Hold or highlight the app and look for Delete or Remove.',
        clutter: [TRIALS, GAMES],
        adb: false
    }
};

/** Preinstalled apps that can be disabled over ADB: only what the text says is lost. */
export const BLOAT: Record<'google' | 'firetv', Array<[pkg: string, what: string, without: string]>> = {
    google: [
        [
            'com.netflix.ninja',
            'Netflix',
            'The Netflix app. Without it, Netflix and the remote’s Netflix button stop working.'
        ],
        [
            'com.amazon.amazonvideo.livingroom',
            'Prime Video',
            'The Prime Video app. Without it, you cannot watch Prime until you enable it again.'
        ],
        ['com.disney.disneyplus', 'Disney+', 'The Disney+ app. Without it, you cannot watch Disney+ here.'],
        [
            'com.google.android.youtube.tvmusic',
            'YouTube Music',
            'Music streaming on the TV. Without it, only YouTube Music stops; YouTube still works.'
        ],
        [
            'com.google.android.play.games',
            'Play Games',
            'Achievements and cloud saves. Without it, some games may not save progress to your account.'
        ],
        [
            'com.google.android.videos',
            'Google TV films',
            'Google’s film store. Without it, films bought from Google may not play.'
        ],
        [
            'com.google.android.feedback',
            'Feedback',
            'Sends problem reports to Google. Without it, nothing you use changes.'
        ]
    ],
    firetv: [
        [
            'com.netflix.ninja',
            'Netflix',
            'The Netflix app. Without it, Netflix and the remote’s Netflix button stop working.'
        ],
        [
            'com.amazon.bueller.photos',
            'Amazon Photos',
            'Shows your Amazon photos and screensaver albums. Without it, those are gone.'
        ],
        [
            'com.amazon.bueller.music',
            'Amazon Music',
            'Music streaming. Without it, Amazon Music and voice music requests stop working.'
        ]
    ]
};

interface AppPick {
    name: string;
    why: string;
    url: string;
    on: PlatformId[];
}

export const APPS: AppPick[] = [
    {
        name: 'Jellyfin',
        why: 'Your own films and series, free and without ads',
        url: 'https://jellyfin.org/downloads/',
        on: ['google', 'firetv', 'webos', 'roku']
    },
    { name: 'Swiftfin', why: 'Jellyfin for Apple TV', url: 'https://github.com/jellyfin/Swiftfin', on: ['tvos'] },
    {
        name: 'Plex',
        why: 'Home media library',
        url: 'https://www.plex.tv/apps-devices/',
        on: ['tizen', 'webos', 'google', 'firetv', 'roku', 'tvos', 'vidaa', 'smartcast']
    },
    {
        name: 'Kodi',
        why: 'Open-source media centre for local files',
        url: 'https://kodi.tv/download/',
        on: ['google', 'firetv']
    },
    {
        name: 'VLC',
        why: 'Plays almost any file',
        url: 'https://www.videolan.org/vlc/',
        on: ['google', 'firetv', 'tvos']
    },
    { name: 'Infuse', why: 'Polished player for network files', url: 'https://firecore.com/infuse', on: ['tvos'] },
    {
        name: 'Projectivy Launcher',
        why: 'A home screen without ads',
        url: 'https://play.google.com/store/apps/details?id=com.spocky.projengmenu',
        on: ['google']
    },
    {
        name: 'Moonlight',
        why: 'Stream games from your PC',
        url: 'https://moonlight-stream.org/',
        on: ['google', 'firetv', 'tvos']
    },
    {
        name: 'Steam Link',
        why: 'Play your Steam games on the TV',
        url: 'https://store.steampowered.com/steamlink/about',
        on: ['google', 'tvos', 'tizen']
    }
];
