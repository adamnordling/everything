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
    age: keyof typeof AGES;
}

export const EMPTY_PROFILE: Profile = { brand: 'samsung', goals: [], level: 'settings', age: 'recent' };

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
    /** Settings only this make has, or where it behaves differently. */
    tips: string[];
    /** Preinstalled packages rated safe to remove by Universal Android Debloater. */
    bloat: Array<[pkg: string, what: string]>;
}

/** Shared by OnePlus, OPPO and realme, which run the same base software. */
const COLOR_BLOAT: Brand['bloat'] = [
    ['com.heytap.browser', 'HeyTap browser'],
    ['com.heytap.market', 'HeyTap app store'],
    ['com.heytap.music', 'Stock music player'],
    ['com.coloros.video', 'Stock video player'],
    ['com.heytap.pictorial', 'Lock screen magazine'],
    ['com.opos.cs', 'Hot Apps (sponsored suggestions)'],
    ['com.nearme.statistics.rom', 'User experience data collection']
];

export const BRANDS: Record<BrandId, Brand> = {
    samsung: {
        name: 'Samsung Galaxy',
        software: 'One UI',
        logo: ['samsung', '#4c7dff'],
        about: 'The most settings of any Android, plus a second set of Samsung apps and services next to Google’s.',
        build: 'About phone ➔ Software information ➔ Build number',
        developerMenu: 'at the bottom of Settings',
        background: 'Battery ➔ Background usage limits',
        tips: [
            '<strong>Battery protection</strong> (Settings ➔ Battery) caps charging to slow wear. Check it again after big updates.',
            'Free the side button from the assistant: Advanced features ➔ Side button.',
            'Turn off tailored ads and marketing: Privacy settings, and your Samsung account’s Customisation Service.',
            '<strong>Maintenance mode</strong> (Device care) hides your data before handing the phone to a repairer.',
            '<strong>Secure Folder</strong> keeps private apps and files behind a separate lock.',
            'The <strong>Good Lock</strong> app from Samsung unlocks deep customisation of navigation, notifications and multitasking.',
            '<strong>Auto Blocker</strong> blocks risky installs. Its maximum restrictions also block USB data, so pause it before using ADB.',
            'RAM Plus (Device care ➔ Memory) uses storage as extra memory; switching it off can feel smoother on 8 GB or more.'
        ],
        bloat: [
            ['com.samsung.android.bixby.wakeup', 'Bixby voice wake-up'],
            ['com.samsung.android.bixby.agent', 'Bixby voice assistant'],
            ['com.samsung.android.app.spage', 'Samsung Free / news feed'],
            ['com.samsung.android.visionintelligence', 'Bixby Vision'],
            ['com.samsung.android.arzone', 'AR Zone'],
            ['com.samsung.android.aremoji', 'AR Emoji'],
            ['com.samsung.android.app.tips', 'Tips'],
            ['com.samsung.android.kidsinstaller', 'Kids mode installer'],
            ['com.samsung.android.game.gamehome', 'Game Launcher']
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
        tips: [
            '<strong>Charging optimisation</strong> (Battery settings) can stop at 80% to slow battery wear.',
            '<strong>Private space</strong> (Security & privacy) hides apps behind a separate lock.',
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
        tips: [
            'On iPhone 15 and newer, set a <strong>charge limit</strong> under Battery ➔ Charging.',
            'Back Tap runs an action when you tap the back: Accessibility ➔ Touch ➔ Back Tap.',
            'On models with an Action button, set it to what you use most.',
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
        tips: [
            'Stop most system ads: search Settings for <strong>Authorization & revocation</strong> and switch off <strong>msa</strong>.',
            'Open Themes, Security, Downloads and File Manager, and switch off <strong>Recommendations</strong> in each one’s settings.',
            'Apps being closed or notifications arriving late? Allow Autostart, set battery to No restrictions and lock the app in recents.',
            'Autostart settings can reset after a system update, so check them again.'
        ],
        bloat: [
            ['com.miui.msa.global', 'System ads service'],
            ['com.miui.analytics', 'Analytics'],
            ['com.xiaomi.mipicks', 'GetApps store'],
            ['com.mi.globalbrowser', 'Mi Browser'],
            ['com.mi.android.globalminusscreen', 'App Vault feed'],
            ['com.miui.player', 'Mi Music'],
            ['com.miui.videoplayer', 'Mi Video'],
            ['com.xiaomi.midrop', 'ShareMe'],
            ['com.xiaomi.glgm', 'Games'],
            ['com.miui.yellowpage', 'Yellow Pages'],
            ['com.miui.cleanmaster', 'Cleaner']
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
        tips: [
            'RAM expansion (About device or Memory settings) uses storage as memory; try turning it off if the phone stutters.',
            'The alert slider or customisable key can be set under system settings.',
            'Turn off app suggestions in the app drawer and folder settings.'
        ],
        bloat: [...COLOR_BLOAT, ['com.oneplus.membership', 'Red Cable Club'], ['net.oneplus.forums', 'OnePlus Community']]
    },
    oppo: {
        name: 'OPPO / realme',
        software: 'ColorOS / realme UI',
        logo: ['oppo', '#1ba784'],
        about: 'Feature-rich, with a number of preinstalled stores, browsers and promotions worth switching off.',
        build: 'About device ➔ Version ➔ Build number',
        developerMenu: 'under System or Additional settings',
        background: 'Apps ➔ App management ➔ the app ➔ Battery usage (allow background activity and auto-launch)',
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
        tips: [
            'Turn off notifications from V-Appstore and the stock browser, or remove them.',
            'Extended RAM uses storage as memory; try turning it off if the phone stutters.'
        ],
        bloat: [
            ['com.vivo.browser', 'vivo browser'],
            ['com.vivo.appstore', 'V-Appstore'],
            ['com.vivo.assistant', 'Assistant']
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
        tips: [
            'The <strong>Moto</strong> app holds the gestures: chop twice for the torch, twist twice for the camera.',
            'Check folders and the app drawer for promoted apps and switch off suggestions.'
        ],
        bloat: [
            ['com.motorola.brapps', 'App Box promotions'],
            ['com.motorola.paks', 'Bundled app packs'],
            ['com.motorola.gamemode', 'Game mode'],
            ['com.motorola.help', 'Feedback']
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
        tips: [
            'In App launch, allow auto-launch, secondary launch and background activity only for apps that must notify you.',
            'Turn off recommendations in HONOR Search and the app market.'
        ],
        bloat: [['com.hihonor.search', 'HONOR Search']]
    },
    huawei: {
        name: 'Huawei',
        software: 'EMUI / HarmonyOS',
        logo: ['huawei', '#ff4d5b'],
        about: 'Newer models ship without Google services, and the newest HarmonyOS does not run Android apps.',
        build: 'About phone ➔ Build number',
        developerMenu: 'under System & updates',
        background: 'Battery or Apps ➔ App launch ➔ Manage manually',
        tips: [
            'Use AppGallery or the app maker’s own site; avoid unofficial Google service installers.',
            'Turn off Petal Search suggestions and AppGallery promotions.'
        ],
        bloat: [
            ['com.huawei.hifolder', 'Cloud folder service'],
            ['com.huawei.search', 'HiSearch'],
            ['com.huawei.himovie.overseas', 'Huawei video'],
            ['com.huawei.tips', 'Feature tips']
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
        tips: [
            '<strong>Battery Care</strong> adapts charging to your habits and can cap the charge level.',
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
        tips: [
            'Set a charging limit under Battery to protect it, especially if you game while plugged in.',
            'ROG phones: use Armoury Crate for per-game performance, and AirTriggers for shoulder buttons.'
        ],
        bloat: [['com.asus.ia.asusapp', 'MyASUS']]
    },
    fairphone: {
        name: 'Fairphone',
        software: 'Fairphone Android',
        logo: ['fairphone', '#59b4e8'],
        about: 'Repairable, long-supported and close to stock Android.',
        build: 'About phone ➔ Build number',
        developerMenu: 'under System',
        background: 'Apps ➔ the app ➔ App battery usage',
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
        tips: ['Check the maker’s own apps for notification and recommendation switches.'],
        bloat: []
    }
};

/** Preinstalled apps from other companies, found on many makes. */
export const COMMON_BLOAT: Brand['bloat'] = [
    ['com.facebook.appmanager', 'Facebook app manager'],
    ['com.facebook.services', 'Facebook services'],
    ['com.facebook.system', 'Facebook installer'],
    ['com.facebook.katana', 'Facebook'],
    ['com.netflix.mediaclient', 'Netflix'],
    ['com.netflix.partner.activation', 'Netflix activation'],
    ['com.linkedin.android', 'LinkedIn'],
    ['com.zhiliaoapp.musically', 'TikTok'],
    ['com.booking', 'Booking.com'],
    ['com.google.android.videos', 'Google TV'],
    ['com.google.android.apps.tachyon', 'Google Meet (formerly Duo)']
];
