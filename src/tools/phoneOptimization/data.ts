// The phones the guide knows. Menu names move between software versions, so paths are a starting point.

export type BrandId =
    | 'samsung'
    | 'pixel'
    | 'iphone'
    | 'xiaomi'
    | 'oneplus'
    | 'oppo'
    | 'vivo'
    | 'motorola'
    | 'nothing'
    | 'honor'
    | 'huawei'
    | 'sony'
    | 'asus'
    | 'fairphone'
    | 'android';

export const GOALS = {
    battery: 'Longer battery life',
    speed: 'Smoother and faster',
    storage: 'Free up space',
    privacy: 'Privacy',
    security: 'Security',
    focus: 'Fewer distractions',
    camera: 'Better photos',
    gaming: 'Gaming'
} as const;

export type Goal = keyof typeof GOALS;

export const LEVELS = {
    settings: 'Settings only',
    computer: 'I can use a computer (ADB)'
} as const;

export const AGES = {
    recent: 'Under 3 years old',
    old: 'Older or slow'
} as const;

export interface Profile {
    brand: BrandId;
    goals: Goal[];
    level: keyof typeof LEVELS;
    /** An id from MODELS for the brand; empty when not sure. */
    model: string;
    /** Only asked when the model is not known. */
    age: keyof typeof AGES;
}

export const EMPTY_PROFILE: Profile = { brand: 'samsung', goals: [], level: 'settings', model: '', age: 'recent' };

export interface Brand {
    name: string;
    software: string;
    logo: [key: string, color: string];
    about: string;
    /** Where the entry that unlocks developer options is. */
    build: string;
    developerMenu: string;
    /** Where this maker restricts apps in the background. */
    background: string;
    /** Where charging can be capped or slowed. */
    charging: string;
    /** Where Private DNS is set; empty on iPhone. */
    dns: string;
    /** Settings only this make has, or where it behaves differently. */
    tips: string[];
    /** Preinstalled packages rated safe to remove by Universal Android Debloater. */
    bloat: Array<[pkg: string, what: string, without: string]>;
}

/** Shared by OnePlus, OPPO and realme, which run the same base software. */
const COLOR_BLOAT: Brand['bloat'] = [
    [
        'com.heytap.browser',
        'HeyTap browser',
        'The maker’s own web browser. Without it, use Chrome or another browser; install one first.'
    ],
    [
        'com.heytap.market',
        'HeyTap app store',
        'The maker’s app store. Without it, its apps stop updating there; the Play Store still works.'
    ],
    [
        'com.heytap.music',
        'Stock music player',
        'Plays music files stored on the phone. Without it, you need another player for local files.'
    ],
    [
        'com.coloros.video',
        'Stock video player',
        'Plays videos stored on the phone. Without it, the gallery may need another video player.'
    ],
    [
        'com.heytap.pictorial',
        'Lock screen magazine',
        'Rotating pictures and stories on the lock screen. Without it, the lock screen keeps your wallpaper.'
    ],
    [
        'com.opos.cs',
        'Hot Apps (sponsored suggestions)',
        'Suggests sponsored apps and games. Without it, fewer promotions; no feature is lost.'
    ],
    [
        'com.nearme.statistics.rom',
        'User experience data collection',
        'Sends usage statistics to the maker. Without it, nothing you use changes.'
    ]
];

export const BRANDS: Record<BrandId, Brand> = {
    samsung: {
        name: 'Samsung',
        software: 'One UI',
        logo: ['samsung', '#4c7dff'],
        about: 'The most settings of any Android, plus a second set of Samsung apps and services next to Google’s.',
        build: 'About phone ➔ Software information ➔ Build number',
        developerMenu: 'at the bottom of Settings',
        background: 'Battery ➔ Background usage limits',
        charging: 'Settings ➔ Battery ➔ Battery protection',
        dns: 'Settings ➔ Connections ➔ More connection settings ➔ Private DNS',
        tips: [
            'Free the side button from the assistant: Advanced features ➔ Side button.',
            'Turn off tailored ads and marketing: Privacy settings, and your Samsung account’s Customisation Service.',
            '<strong>Secure Folder</strong> keeps private apps and files behind a separate lock.',
            'The <strong>Good Lock</strong> app from Samsung unlocks deep customisation of navigation, notifications and multitasking.',
            'RAM Plus (Device care ➔ Memory) uses storage as extra memory; switching it off can feel smoother on 8 GB or more.'
        ],
        bloat: [
            [
                'com.samsung.android.bixby.wakeup',
                'Bixby voice wake-up',
                'Listens for "Hi Bixby". Without it, the voice wake-up stops working.'
            ],
            [
                'com.samsung.android.bixby.agent',
                'Bixby voice assistant',
                'Samsung’s voice assistant. Without it, Bixby commands, Routines by voice and the Bixby side button action stop working.'
            ],
            [
                'com.samsung.android.app.spage',
                'Samsung Free / news feed',
                'The news feed left of the home screen. Without it, that page is gone.'
            ],
            [
                'com.samsung.android.visionintelligence',
                'Bixby Vision',
                'Recognises objects and text through the camera. Without it, Bixby Vision no longer works; Google Lens can replace it.'
            ],
            [
                'com.samsung.android.arzone',
                'AR Zone',
                'Hub for augmented reality extras. Without it, AR Zone and its doodles are gone; the normal camera works.'
            ],
            [
                'com.samsung.android.aremoji',
                'AR Emoji',
                'Animated avatars of your face. Without it, AR Emoji stickers and avatars stop working.'
            ],
            [
                'com.samsung.android.app.tips',
                'Tips',
                'How-to notifications and articles. Without it, no more tips; no feature is lost.'
            ],
            [
                'com.samsung.android.kidsinstaller',
                'Kids mode installer',
                'Installs Samsung Kids mode. Without it, Kids mode cannot be set up.'
            ],
            [
                'com.samsung.android.game.gamehome',
                'Game Launcher',
                'Collects games in one place. Without it, the Game Launcher is gone; games still run.'
            ]
        ]
    },
    pixel: {
        name: 'Google Pixel',
        software: 'Pixel Android',
        logo: ['google', '#4285f4'],
        about: 'Google’s own phones: clean software, updates first and little preinstalled beyond Google apps.',
        build: 'About phone ➔ Build number',
        developerMenu: 'under System',
        background: 'Apps ➔ the app ➔ App battery usage',
        charging: 'Settings ➔ Battery ➔ Charging optimisation',
        dns: 'Settings ➔ Network & internet ➔ Private DNS',
        tips: [
            '<strong>Call Screen</strong> and spam protection in the Phone app deal with unknown callers (availability varies by country).',
            'Customise the quick tap on the back of the phone under System ➔ Gestures.'
        ],
        bloat: []
    },
    iphone: {
        name: 'iPhone',
        software: 'iOS',
        logo: ['apple', '#d8dbe0'],
        about: 'Little bloat and no developer tweaks. The gains come from privacy, battery and storage settings.',
        build: '',
        developerMenu: '',
        background: 'General ➔ Background App Refresh',
        charging: '',
        dns: '',
        tips: [
            'Back Tap runs an action when you tap the back: Accessibility ➔ Touch ➔ Back Tap.',
            'Hold the space bar to move the text cursor like a trackpad.'
        ],
        bloat: []
    },
    xiaomi: {
        name: 'Xiaomi / Redmi / POCO',
        software: 'HyperOS',
        logo: ['xiaomi', '#ff6900'],
        about: 'Strong hardware for the money, but ads and recommendations inside system apps, and aggressive app closing.',
        build: 'About phone ➔ OS version (tap it)',
        developerMenu: 'under Additional settings',
        background: 'Apps ➔ Permissions ➔ Autostart, and each app’s Battery saver ➔ No restrictions',
        charging: 'Settings ➔ Battery ➔ battery protection or smart charging',
        dns: 'Settings ➔ Connection & sharing ➔ Private DNS',
        tips: [
            'Stop most system ads: search Settings for <strong>Authorization & revocation</strong> and switch off <strong>msa</strong>.',
            'Open Themes, Security, Downloads and File Manager, and switch off <strong>Recommendations</strong> in each one’s settings.',
            'Apps being closed or notifications arriving late? Allow Autostart, set battery to No restrictions and lock the app in recents.',
            'Autostart settings can reset after a system update, so check them again.'
        ],
        bloat: [
            [
                'com.miui.msa.global',
                'System ads service',
                'Delivers ads inside system apps. Without it, fewer ads; some apps may still need ad switches turned off.'
            ],
            ['com.miui.analytics', 'Analytics', 'Sends usage data to Xiaomi. Without it, nothing you use changes.'],
            [
                'com.xiaomi.mipicks',
                'GetApps store',
                'Xiaomi’s app store. Without it, Xiaomi apps stop updating there; the Play Store still works.'
            ],
            [
                'com.mi.globalbrowser',
                'Mi Browser',
                'Xiaomi’s web browser. Without it, use Chrome or another browser; install one first.'
            ],
            [
                'com.mi.android.globalminusscreen',
                'App Vault feed',
                'The cards and news page left of the home screen. Without it, that page is gone.'
            ],
            [
                'com.miui.player',
                'Mi Music',
                'Plays music files on the phone. Without it, you need another player for local files.'
            ],
            [
                'com.miui.videoplayer',
                'Mi Video',
                'Plays videos on the phone. Without it, you need another video player.'
            ],
            ['com.xiaomi.midrop', 'ShareMe', 'Sends files to nearby phones. Without it, use Quick Share or LocalSend.'],
            ['com.xiaomi.glgm', 'Games', 'A games hub with promotions. Without it, your installed games still run.'],
            [
                'com.miui.yellowpage',
                'Yellow Pages',
                'Business directory and caller lookup. Without it, some unknown callers are no longer named.'
            ],
            [
                'com.miui.cleanmaster',
                'Cleaner',
                'Built-in junk cleaner. Without it, the Cleaner shortcut stops working; Android’s storage settings still do.'
            ]
        ]
    },
    oneplus: {
        name: 'OnePlus',
        software: 'OxygenOS',
        logo: ['oneplus', '#f5333f'],
        about: 'Fast and fairly clean, with strict background management you may need to relax for some apps.',
        build: 'About device ➔ Version ➔ Build number',
        developerMenu: 'under System or Additional settings',
        background: 'Apps ➔ App management ➔ the app ➔ Battery usage (allow background activity and auto-launch)',
        charging: 'Settings ➔ Battery ➔ Battery health or charging optimisation',
        dns: 'Settings ➔ Connection & sharing (or Mobile network) ➔ Private DNS',
        tips: [
            'RAM expansion (About device or Memory settings) uses storage as memory; try turning it off if the phone stutters.',
            'The alert slider or customisable key can be set under system settings.',
            'Turn off app suggestions in the app drawer and folder settings.'
        ],
        bloat: [
            ...COLOR_BLOAT,
            [
                'com.oneplus.membership',
                'Red Cable Club',
                'OnePlus member offers. Without it, no member rewards in an app.'
            ],
            [
                'net.oneplus.forums',
                'OnePlus Community',
                'OnePlus community forum app. Without it, use the forum in a browser.'
            ]
        ]
    },
    oppo: {
        name: 'OPPO / realme',
        software: 'ColorOS / realme UI',
        logo: ['oppo', '#1ba784'],
        about: 'Feature-rich, with a number of preinstalled stores, browsers and promotions worth switching off.',
        build: 'About device ➔ Version ➔ Build number',
        developerMenu: 'under System or Additional settings',
        background: 'Apps ➔ App management ➔ the app ➔ Battery usage (allow background activity and auto-launch)',
        charging: 'Settings ➔ Battery ➔ smart charging or charging limit',
        dns: 'Settings ➔ Connection & sharing ➔ Private DNS',
        tips: [
            'Switch off recommendations in the app drawer, folders, App Market and Theme Store.',
            'RAM expansion uses storage as memory; try turning it off if the phone stutters.',
            'Auto-launch controls which apps may start themselves; allow only what must notify you.'
        ],
        bloat: COLOR_BLOAT
    },
    vivo: {
        name: 'vivo / iQOO',
        software: 'Funtouch OS / OriginOS',
        logo: ['vivo', '#415fff'],
        about: 'Good cameras and batteries, with its own store, browser and assistant alongside Google’s.',
        build: 'About phone ➔ Software version',
        developerMenu: 'under System management or Additional settings',
        background: 'Battery ➔ Background power consumption management, and Apps ➔ Autostart',
        charging: 'Settings ➔ Battery ➔ charging protection',
        dns: 'Settings ➔ Other networks & connections ➔ Private DNS',
        tips: [
            'Turn off notifications from V-Appstore and the stock browser, or remove them.',
            'Extended RAM uses storage as memory; try turning it off if the phone stutters.'
        ],
        bloat: [
            [
                'com.vivo.browser',
                'vivo browser',
                'vivo’s web browser. Without it, use Chrome or another browser; install one first.'
            ],
            [
                'com.vivo.appstore',
                'V-Appstore',
                'vivo’s app store. Without it, vivo apps stop updating there; the Play Store still works.'
            ],
            [
                'com.vivo.assistant',
                'Assistant',
                'vivo’s assistant and suggestion cards. Without it, those cards and suggestions are gone.'
            ]
        ]
    },
    motorola: {
        name: 'Motorola',
        software: 'Hello UX',
        logo: ['motorola', '#5c92fa'],
        about: 'Close to plain Android with a few useful gestures. Cheaper models may carry promoted apps.',
        build: 'About phone ➔ Build number',
        developerMenu: 'under System',
        background: 'Apps ➔ the app ➔ App battery usage',
        charging: 'Settings ➔ Battery ➔ optimised charging or charge limit',
        dns: 'Settings ➔ Network & internet ➔ Private DNS',
        tips: [
            'The <strong>Moto</strong> app holds the gestures: chop twice for the torch, twist twice for the camera.',
            'Check folders and the app drawer for promoted apps and switch off suggestions.'
        ],
        bloat: [
            [
                'com.motorola.brapps',
                'App Box promotions',
                'Suggests partner apps. Without it, fewer promotions; no feature is lost.'
            ],
            [
                'com.motorola.paks',
                'Bundled app packs',
                'Installs bundled app packs. Without it, no extra apps get added this way.'
            ],
            [
                'com.motorola.gamemode',
                'Game mode',
                'Motorola’s game tools. Without it, blocking and performance options while gaming are gone.'
            ],
            [
                'com.motorola.help',
                'Feedback',
                'Sends feedback and offers help. Without it, you cannot report problems from that app.'
            ]
        ]
    },
    nothing: {
        name: 'Nothing / CMF',
        software: 'Nothing OS',
        logo: ['android', '#e6e8eb'],
        about: 'Clean, near-stock software with its own look and, on some models, Glyph lights.',
        build: 'About phone ➔ Build number',
        developerMenu: 'under System',
        background: 'Apps ➔ the app ➔ App battery usage',
        charging: 'Settings ➔ Battery ➔ Battery health',
        dns: 'Settings ➔ Network & internet ➔ Private DNS',
        tips: [
            'Glyph Interface settings choose which people and apps light the back, which can replace screen checks.',
            'Pick the monochrome icon pack and widgets for a calmer home screen.'
        ],
        bloat: []
    },
    honor: {
        name: 'HONOR',
        software: 'MagicOS',
        logo: ['honor', '#3aa0ff'],
        about: 'Capable hardware with its own services and a strict launch manager.',
        build: 'About phone ➔ Build number',
        developerMenu: 'under System & updates',
        background: 'Apps ➔ App launch ➔ switch the app to Manage manually',
        charging: 'Settings ➔ Battery ➔ smart charge',
        dns: 'Settings ➔ Mobile network or More connections ➔ Private DNS',
        tips: [
            'In App launch, allow auto-launch, secondary launch and background activity only for apps that must notify you.',
            'Turn off recommendations in HONOR Search and the app market.'
        ],
        bloat: [
            [
                'com.hihonor.search',
                'HONOR Search',
                'HONOR’s swipe-down search. Without it, that search and its suggestions stop working.'
            ]
        ]
    },
    huawei: {
        name: 'Huawei',
        software: 'EMUI / HarmonyOS',
        logo: ['huawei', '#ff4d5b'],
        about: 'Newer models ship without Google services, and the newest HarmonyOS does not run Android apps.',
        build: 'About phone ➔ Build number',
        developerMenu: 'under System & updates',
        background: 'Battery or Apps ➔ App launch ➔ Manage manually',
        charging: 'Settings ➔ Battery ➔ smart charge',
        dns: 'Settings ➔ More connections ➔ Private DNS',
        tips: [
            'Use AppGallery or the app maker’s own site; avoid unofficial Google service installers.',
            'Turn off Petal Search suggestions and AppGallery promotions.'
        ],
        bloat: [
            [
                'com.huawei.hifolder',
                'Cloud folder service',
                'Cloud-backed folders with suggested apps. Without it, folder recommendations are gone.'
            ],
            [
                'com.huawei.search',
                'HiSearch',
                'Huawei’s swipe-down search. Without it, that search and its suggestions stop working.'
            ],
            [
                'com.huawei.himovie.overseas',
                'Huawei video',
                'Huawei’s video streaming app. Without it, its subscriptions play nowhere on the phone.'
            ],
            [
                'com.huawei.tips',
                'Feature tips',
                'How-to notifications and articles. Without it, no more tips; no feature is lost.'
            ]
        ]
    },
    sony: {
        name: 'Sony Xperia',
        software: 'Xperia Android',
        logo: ['sony', '#e6e8eb'],
        about: 'Near-stock Android with creator camera tools and good battery care.',
        build: 'About phone ➔ Build number',
        developerMenu: 'under System',
        background: 'Apps ➔ the app ➔ App battery usage',
        charging: 'Settings ➔ Battery ➔ Battery Care',
        dns: 'Settings ➔ Network & internet ➔ Private DNS',
        tips: [
            'STAMINA mode stretches a low battery.',
            'Side sense and the shutter button can launch apps and the camera.'
        ],
        bloat: []
    },
    asus: {
        name: 'ASUS (Zenfone / ROG)',
        software: 'ZenUI / ROG UI',
        logo: ['asus', '#4aa3df'],
        about: 'Compact Zenfones and gaming ROG phones, with detailed performance and charging controls.',
        build: 'About phone ➔ Software information ➔ Build number',
        developerMenu: 'under System',
        background: 'Battery ➔ the app’s background setting, and the auto-start manager',
        charging: 'Settings ➔ Battery ➔ charging limit',
        dns: 'Settings ➔ Network & internet ➔ Private DNS',
        tips: ['ROG phones: use Armoury Crate for per-game performance, and AirTriggers for shoulder buttons.'],
        bloat: [
            [
                'com.asus.ia.asusapp',
                'MyASUS',
                'Support, warranty and updates for ASUS products. Without it, check warranty on the ASUS website.'
            ]
        ]
    },
    fairphone: {
        name: 'Fairphone',
        software: 'Fairphone Android',
        logo: ['fairphone', '#59b4e8'],
        about: 'Repairable, long-supported and close to stock Android.',
        build: 'About phone ➔ Build number',
        developerMenu: 'under System',
        background: 'Apps ➔ the app ➔ App battery usage',
        charging: 'Settings ➔ Battery ➔ charging optimisation',
        dns: 'Settings ➔ Network & internet ➔ Private DNS',
        tips: [
            'Replace the battery or screen yourself with official parts instead of replacing the phone.',
            'Privacy-focused users can look at /e/OS, which is offered for several Fairphone models.'
        ],
        bloat: []
    },
    android: {
        name: 'Other Android',
        software: 'Android',
        logo: ['android', '#3ddc84'],
        about: 'General Android steps. Search Settings for a name if a menu is somewhere else.',
        build: 'About phone ➔ Build number',
        developerMenu: 'under System or at the bottom of Settings',
        background: 'Apps ➔ the app ➔ Battery',
        charging: 'Settings ➔ Battery',
        dns: 'Settings ➔ Network & internet (or Connections) ➔ Private DNS',
        tips: ['Check the maker’s own apps for notification and recommendation switches.'],
        bloat: []
    }
};

/** Preinstalled apps from other companies, found on many makes. */
export const COMMON_BLOAT: Brand['bloat'] = [
    [
        'com.facebook.appmanager',
        'Facebook app manager',
        'Updates preinstalled Facebook apps in the background. Without it, they update only through the app store.'
    ],
    [
        'com.facebook.services',
        'Facebook services',
        'Background service for Facebook apps. Without it, Facebook’s preinstalled hooks stop; the store version still works.'
    ],
    [
        'com.facebook.system',
        'Facebook installer',
        'Lets Facebook install apps itself. Without it, nothing you use changes.'
    ],
    [
        'com.facebook.katana',
        'Facebook',
        'The Facebook app. Without it, use the website or reinstall it from the store.'
    ],
    [
        'com.netflix.mediaclient',
        'Netflix',
        'The Netflix app. Without it, you cannot watch Netflix until you reinstall it.'
    ],
    [
        'com.netflix.partner.activation',
        'Netflix activation',
        'Handles bundled Netflix offers. Without it, a free Netflix offer with the phone may not activate.'
    ],
    [
        'com.linkedin.android',
        'LinkedIn',
        'The LinkedIn app. Without it, use the website or reinstall it from the store.'
    ],
    [
        'com.zhiliaoapp.musically',
        'TikTok',
        'The TikTok app. Without it, use the website or reinstall it from the store.'
    ],
    ['com.booking', 'Booking.com', 'The Booking.com app. Without it, use the website or reinstall it from the store.'],
    [
        'com.google.android.videos',
        'Google TV',
        'Google’s film and TV app. Without it, films bought from Google will not play there.'
    ],
    [
        'com.google.android.apps.tachyon',
        'Google Meet (formerly Duo)',
        'Google’s video calling app. Without it, you cannot take Meet or Duo calls in the app.'
    ]
];
