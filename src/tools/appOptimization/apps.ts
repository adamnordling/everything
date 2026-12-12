// The programs the guide knows: what to set, what people forget, and how they compare.
import { MORE_EDITORS } from './dev';
import { GAMES, group, warnIf } from './games';
import { IDE_TIER_DATABASE } from './ideData';
import { AUDIO_APPS, IMAGE_APPS, MORE_MEDIA, MORE_MUSIC, MORE_RECORDING, VIDEO_EDITORS } from './media';
import { CLEANERS, MORE_LAUNCHERS, MORE_UTILITIES, NOTES } from './system';
import { MORE_BROWSERS, MORE_CHAT, MORE_PASSWORDS } from './web';

export type Os = 'windows' | 'macos' | 'linux';
export type Gpu = 'unknown' | 'nvidia' | 'amd' | 'intel';

export interface Hardware {
    os: Os;
    gpu: Gpu;
    /** Total memory in GB, rounded to a common size; 0 when unknown. */
    ram: number;
}

/** A row of the settings list; rows with the same group sit under one heading. */
export type Setting = [name: string, value: string, why?: string, group?: string];
export type Warning = [text: string, tone?: 'info' | 'warn' | 'danger'];
export type Tier = 'S+' | 'S' | 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C';

export type CategoryId =
    | 'editors'
    | 'browsers'
    | 'notes'
    | 'passwords'
    | 'chat'
    | 'music'
    | 'media'
    | 'games'
    | 'launchers'
    | 'recording'
    | 'video'
    | 'images'
    | 'audio'
    | 'utilities'
    | 'cleaners';

export interface Category {
    name: string;
    /** Stroke shapes on a 24 x 24 grid. */
    icon: string;
    /** What the tier order means, when it is not a general pick. */
    ranking?: string;
}

export const CATEGORIES: Record<CategoryId, Category> = {
    editors: { name: 'Code editors', icon: '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>' },
    browsers: {
        name: 'Browsers',
        icon: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
        ranking:
            'Ordered by the best everyday pick for most people. The privacy-focused ones suit threats most people don’t face.'
    },
    notes: {
        name: 'Notes',
        icon: '<path d="M4 4h12l4 4v12H4zM8 12h8M8 16h5"/>',
        ranking: 'Ordered by how well your notes last and stay yours.'
    },
    passwords: {
        name: 'Passwords',
        icon: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
        ranking: 'Ordered by security, track record and value for most people.'
    },
    chat: { name: 'Chat', icon: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>' },
    music: {
        name: 'Music',
        icon: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
        ranking: 'Streaming services and local players together, ordered by sound and value for most listeners.'
    },
    media: {
        name: 'Video players',
        icon: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M10 9l5 3-5 3z"/>'
    },
    games: {
        name: 'Games',
        icon: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3M16 11.5h.01M18 14h.01"/>',
        ranking: 'Ordered by how easily it runs well on a modest PC.'
    },
    launchers: { name: 'Launchers', icon: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>' },
    recording: { name: 'Recording', icon: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/>' },
    video: {
        name: 'Video editing',
        icon: '<rect x="2" y="5" width="14" height="14" rx="2"/><path d="M16 10l6-3v10l-6-3"/>'
    },
    images: {
        name: 'Images & 3D',
        icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
        ranking: 'Photo, painting, vector and 3D programs ordered together: choose by the job, not only the tier.'
    },
    audio: {
        name: 'Audio',
        icon: '<path d="M2 12h3l3-8 4 16 3-8h7"/>',
        ranking: 'Editors and music-making programs together: choose by the job.'
    },
    utilities: {
        name: 'Utilities',
        icon: '<path d="M14 7a4 4 0 0 0 5 5l-9 9a2 2 0 0 1-3-3l9-9a4 4 0 0 0-2-2z"/>',
        ranking: 'Different jobs, ordered by how useful and trustworthy each is.'
    },
    cleaners: {
        name: 'Cleaners',
        icon: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
        ranking:
            'Ordered by safety and usefulness. A healthy PC doesn’t need a cleaner, and registry cleaners give no speed gain.'
    }
};

export interface App {
    id: string;
    category: CategoryId;
    name: string;
    tier: Tier;
    price: string;
    url: string;
    verdict: string;
    good: string[];
    bad: string[];
    settings: (hw: Hardware) => Setting[];
    tips: string[];
    /** Who actually uses it, and why. */
    usedBy?: string;
    /** Systems it runs on; every system when left out. */
    os?: Os[];
    /** Memory in GB below which the page warns. */
    minRam?: number;
    /** Warnings for this hardware, shown above the settings. */
    warnings?: (hw: Hardware) => Warning[];
    /** The second line on its tile, instead of the facts. */
    glance?: string;
    /** Extra facts shown above the lists. */
    facts?: Array<[label: string, value: string]>;
    addons?: Array<{ name: string; purpose: string }>;
    config?: { title: string; code: string };
}

const when = (condition: boolean, ...settings: Setting[]): Setting[] => (condition ? settings : []);

/** Memory is known and is the smallest size. */
const lowRam = (hw: Hardware): boolean => hw.ram > 0 && hw.ram <= 8;

/** Checklists for the editors; everything else about them lives in the IDE database. */
const EDITOR_SETTINGS: Record<string, (hw: Hardware) => Setting[]> = {
    neovim: () => [
        ['LazyVim starter', 'Installed', 'LSP, formatting and menus without writing the config yourself.'],
        ['A Nerd Font in your terminal', 'Set', 'Without it, icons show as boxes.'],
        ['Language servers (:Mason)', 'Installed'],
        ['System clipboard (clipboard=unnamedplus)', 'On']
    ],
    zed: () => [
        ['Telemetry: diagnostics and metrics', 'Off'],
        ['Base keymap', 'The one you know'],
        ['Format on save', 'On'],
        ['Autosave', 'On focus change'],
        ['Tab size', 'Match your formatter']
    ],
    vscode: hw => [
        ['Telemetry level', 'off'],
        ['Format on save', 'On'],
        ['Minimap', 'Off', 'Saves drawing work on every keystroke.'],
        ['Smooth scrolling', 'Off'],
        ['Files: auto save', 'onFocusChange'],
        ['Unused extensions', 'Disabled'],
        ...when(hw.os === 'windows', [
            'Code in WSL',
            'Use the WSL extension',
            'Much faster than reaching Linux files from Windows.'
        ])
    ],
    cursor: () => [
        ['Privacy Mode', 'On', 'Your code is not kept for training.'],
        ['.cursorignore for secrets', 'Created'],
        ['Format on save', 'On'],
        ['Minimap', 'Off']
    ],
    jetbrains: hw => [
        [
            'Memory heap',
            hw.ram >= 32 ? '4096 MB' : hw.ram >= 16 ? '3072 MB' : '2048 MB',
            'Help ➔ Change Memory Settings.'
        ],
        ['Unused bundled plugins', 'Disabled'],
        ['Code Vision inlay hints', 'Off'],
        ['Generated folders', 'Marked as excluded'],
        ['Data sharing', 'Off']
    ]
};

const EDITORS: App[] = IDE_TIER_DATABASE.map(ide => ({
    id: ide.id,
    category: 'editors',
    name: ide.name,
    tier: ide.tier,
    price: ide.pricing,
    url: ide.downloadUrl,
    verdict: ide.verdict,
    good: ide.pros,
    bad: ide.cons,
    settings: EDITOR_SETTINGS[ide.id] ?? ((): Setting[] => []),
    tips: ide.keyTips,
    facts: [
        ['Engine', ide.engine],
        ['Idle memory', ide.ramFootprint],
        ['Cold start', ide.coldStartup],
        ['Telemetry', ide.telemetryStatus],
        ['Learning curve', ide.learningCurve]
    ],
    addons: ide.recommendedExtensions,
    ...(ide.debloatJsonSnippet
        ? { config: { title: ide.debloatSettingsTitle ?? 'Settings', code: ide.debloatJsonSnippet } }
        : {})
}));

const encoder = (gpu: Gpu): string =>
    ({
        nvidia: 'NVIDIA NVENC (AV1 or HEVC)',
        amd: 'AMD hardware (AV1 or HEVC)',
        intel: 'QuickSync (AV1 or HEVC)',
        unknown: 'Your GPU’s hardware encoder'
    })[gpu];

/** The encoder's own quality options, which differ by graphics card. */
const ENCODER_ROWS: Record<Gpu, Setting[]> = {
    nvidia: [
        ['Preset', 'P5 Quality', 'P6 or P7 if the card has room to spare.'],
        ['Tuning', 'High quality'],
        ['Multipass', 'Two passes (quarter resolution)'],
        ['Look-ahead', 'Off', 'Costs game performance for little gain.'],
        ['Psycho visual tuning', 'On']
    ],
    amd: [
        ['Preset', 'Quality'],
        ['Pre-analysis', 'Off', 'Costs game performance.']
    ],
    intel: [
        ['Preset', 'Balanced'],
        ['Look-ahead', 'Off']
    ],
    unknown: []
};

const OTHERS: App[] = [
    {
        id: 'firefox',
        category: 'browsers',
        name: 'Firefox',
        tier: 'S',
        price: 'Free, open source',
        url: 'https://www.mozilla.org/firefox/',
        verdict: 'The best choice if you want full ad blocking and to avoid a Chromium monopoly.',
        good: ['Runs the full uBlock Origin', 'Strong privacy settings and containers'],
        bad: ['A few sites are only tested in Chrome', 'Defaults still need tightening'],
        settings: () => [
            ['uBlock Origin extension', 'Installed'],
            ['Enhanced Tracking Protection', 'Strict'],
            ['DNS over HTTPS', 'Increased protection'],
            ['Send technical and interaction data', 'Off'],
            ['Sponsored shortcuts and stories on new tab', 'Off'],
            ['HTTPS-Only Mode', 'On']
        ],
        tips: ['Containers keep work, shopping and social logins apart.', 'about:unloads frees memory from idle tabs.']
    },
    {
        id: 'brave',
        category: 'browsers',
        name: 'Brave',
        tier: 'A',
        price: 'Free, open source',
        url: 'https://brave.com/',
        verdict: 'Chrome compatibility with blocking built in, once the extras are switched off.',
        good: ['Blocks ads without extensions', 'Runs Chrome extensions'],
        bad: ['Ships crypto, VPN and AI promotions', 'Chromium based'],
        settings: () => [
            ['Shields: trackers and ads', 'Aggressive'],
            ['Rewards, Wallet, VPN and Leo buttons', 'Hidden'],
            ['Memory Saver', 'On'],
            ['Continue running background apps', 'Off'],
            ['Privacy-preserving analytics and usage ping', 'Off']
        ],
        tips: ['Aggressive Shields can break a site: lower it for that site only.']
    },
    {
        id: 'chrome',
        category: 'browsers',
        name: 'Chrome',
        tier: 'B',
        price: 'Free',
        url: 'https://www.google.com/chrome/',
        verdict: 'Compatible with everything, but the weakest for privacy and ad blocking.',
        good: ['Everything is tested in it', 'Excellent sync and developer tools'],
        bad: ['Only the lighter uBlock Origin Lite works', 'Tied to Google advertising'],
        settings: () => [
            ['uBlock Origin Lite', 'Installed'],
            ['Memory Saver', 'On'],
            ['Ad privacy: topics and measurement', 'Off'],
            ['Continue running background apps', 'Off'],
            ['Third-party cookies', 'Blocked'],
            ['Help improve Chrome', 'Off']
        ],
        tips: ['chrome://discards shows what each tab is using.']
    },
    {
        id: 'edge',
        category: 'browsers',
        name: 'Edge',
        tier: 'B',
        price: 'Free',
        url: 'https://www.microsoft.com/edge',
        verdict: 'Fine if you already use it, after switching off a long list of extras.',
        good: ['Sleeping and vertical tabs', 'Already installed on Windows'],
        bad: ['Shopping, sidebar and feed clutter', 'Nags to be the default'],
        settings: () => [
            ['Startup boost', 'Off'],
            ['Run background extensions and apps when closed', 'Off'],
            ['Sleeping tabs', 'On'],
            ['Sidebar and Copilot button', 'Off'],
            ['Shopping suggestions', 'Off'],
            ['News feed on new tab', 'Off'],
            ['Diagnostic data and personalised ads', 'Off']
        ],
        tips: ['Efficiency mode helps on battery.']
    },
    {
        id: 'spotify',
        category: 'music',
        name: 'Spotify',
        tier: 'A',
        price: 'Free, or Premium',
        url: 'https://www.spotify.com/download/',
        verdict: 'The biggest ecosystem and the best discovery; check the quality settings.',
        good: ['Plays on almost every device', 'Playlists and recommendations'],
        bad: ['Quality is not at maximum by default', 'Home screen mixes in podcasts and promos'],
        settings: () => [
            ['Streaming quality', 'Lossless or Very high', 'Premium only.'],
            ['Download quality', 'Very high'],
            ['Auto adjust quality', 'Off', 'Stops it dropping quality silently.'],
            ['Normalize volume', 'Off', 'Keeps the original dynamics; leave on if loudness jumps bother you.'],
            ['Open Spotify automatically at login', 'No'],
            ['Hardware acceleration', 'On', 'Turn off only if the window flickers or stutters.'],
            ['Share listening activity', 'Off']
        ],
        tips: [
            'Set quality on every device: it does not sync.',
            'Ctrl+K (Cmd+K on Mac) opens quick search.',
            'Offline downloads save data on laptops that tether.'
        ]
    },
    {
        id: 'apple-music',
        category: 'music',
        name: 'Apple Music',
        tier: 'A',
        price: 'Subscription',
        url: 'https://www.apple.com/apple-music/',
        verdict: 'Lossless at no extra cost; best inside Apple’s ecosystem.',
        good: ['Lossless and spatial audio included', 'Keeps your own library alongside'],
        bad: ['Weaker on Windows than on Mac and iPhone', 'No free tier'],
        settings: () => [
            ['Lossless audio', 'On'],
            ['Streaming and download quality', 'Lossless', 'Hi-res needs an external DAC.'],
            ['Sound Enhancer', 'Off'],
            ['Dolby Atmos', 'Automatic']
        ],
        tips: ['Bluetooth headphones cannot play true lossless; wired ones can.']
    },
    {
        id: 'tidal',
        category: 'music',
        name: 'Tidal',
        tier: 'B+',
        price: 'Subscription',
        url: 'https://tidal.com/',
        verdict: 'For people who care about hi-res and have the gear to hear it.',
        good: ['Hi-res lossless', 'Exclusive mode bypasses the system mixer'],
        bad: ['Smaller social side and device support'],
        settings: () => [
            ['Streaming quality', 'Max'],
            ['Exclusive mode', 'On', 'With a DAC; other apps go silent meanwhile.'],
            ['Volume normalization', 'Off'],
            ['Start at login', 'Off']
        ],
        tips: ['Match your DAC’s sample rate in the system sound settings if exclusive mode is off.']
    },
    {
        id: 'foobar2000',
        category: 'music',
        name: 'foobar2000',
        tier: 'A',
        price: 'Free',
        url: 'https://www.foobar2000.org/',
        verdict: 'The lightest way to play your own music files perfectly.',
        good: ['Tiny and fast', 'Deeply customisable'],
        bad: ['Local files only', 'Plain until you set it up'],
        settings: hw => [
            ['ReplayGain', 'Album mode'],
            ...when(hw.os === 'windows', ['Output', 'WASAPI exclusive', 'Bit-perfect playback to a DAC.']),
            ['Buffer length', 'Default; raise if audio crackles']
        ],
        tips: ['Scan your library for ReplayGain once for even volume.']
    },
    {
        id: 'discord',
        category: 'chat',
        name: 'Discord',
        tier: 'A',
        price: 'Free, or Nitro',
        url: 'https://discord.com/download',
        verdict:
            'Unbeatable for communities and gaming voice, but heavy and chatty by default, and screen sharing breaks in predictable ways.',
        good: ['Excellent voice and screen sharing', 'Everyone is there'],
        bad: ['Memory hungry', 'Collects usage data unless told not to', 'Screen share varies a lot between PCs'],
        facts: [
            ['Linux sharing', 'Needs PipeWire; no app audio'],
            ['Idle memory', 'Hundreds of MB, more with many servers'],
            ['Fixes below', 'Black screen, no audio, stutter']
        ],
        warnings: hw => [
            ...warnIf(hw.os === 'linux', [
                'Screen sharing on Linux needs PipeWire on Wayland, and the official client doesn’t send the shared app’s sound. Vesktop, an open-source client, adds it.',
                'warn'
            ]),
            ...warnIf(lowRam(hw), [
                'Discord alone can use around a gigabyte. At 8 GB or less, quit it when you are not using it and turn off the animation settings below.',
                'warn'
            ]),
            ...warnIf(hw.gpu === 'intel', [
                'Streaming a game on integrated graphics is hard: share at 720p and 30 FPS.',
                'warn'
            ])
        ],
        settings: hw => [
            ...group('Startup and background', [
                ['Open Discord (Windows settings)', 'Off', 'Otherwise it sits in the tray using memory all day.'],
                ['Close button minimizes to tray', 'Off to really quit', 'Quitting frees its memory.']
            ]),
            ...group('Voice', [
                ['Input mode', 'Push to talk', 'Beats voice activity in noisy rooms.'],
                ['Noise suppression', 'Krisp', 'Cuts keyboard and fan noise. Turn it off if it clips your voice.'],
                ['Echo cancellation', 'On with speakers, off with headphones'],
                ['Automatic gain control', 'Off', 'Stops the volume pumping once your mic level is right.'],
                ['Attenuation', 'Off', 'Stops Discord lowering the game while people speak.'],
                ['Quality of Service high packet priority', 'Off', 'Fixes cut-outs and lag on some routers.']
            ]),
            ...group('Screen share and streaming', [
                [
                    'Use our latest technology to capture your screen',
                    'Try both ways',
                    'What fixes one PC breaks another, so test it.'
                ],
                ['Hardware acceleration', 'On; off if the stream is black', 'Voice & Video ➔ Advanced.'],
                ['H.264 hardware acceleration', 'On', 'Moves encoding to the graphics card instead of the processor.'],
                [
                    'Stream resolution and frame rate',
                    hw.gpu === 'intel' || lowRam(hw) ? '720p, 30 FPS' : '1080p, 60 FPS if your plan allows',
                    'Higher needs Nitro.'
                ],
                [
                    'What you share',
                    'The game window, not the screen',
                    'Fewer pixels to encode, and your other windows stay private.'
                ],
                [
                    'Privilege level',
                    'Game and Discord the same',
                    'A game run as administrator shows black unless Discord is too.'
                ]
            ]),
            ...group('Performance', [
                ['Game overlay', 'Off', 'Turn it on only for games that need it.'],
                ['Reduced motion and animated emoji', 'Reduced and off', 'Fewer animations, less processor use.'],
                ['Automatically play GIFs', 'Off']
            ]),
            ...group('Privacy and account', [
                ['Use data to improve Discord and to personalise', 'Off'],
                ['Share detected activity', 'Off'],
                ['DMs from server members', 'Off for large servers'],
                ['Two-factor authentication', 'On']
            ])
        ],
        tips: [
            'Black screen when sharing: update the graphics driver, then change “latest technology” and hardware acceleration one at a time. If it still fails, add the game in OBS and send the OBS Virtual Camera.',
            'No sound on a stream: Windows Sound ➔ your device ➔ Properties ➔ Advanced ➔ untick “Allow applications to take exclusive control”.',
            'Stream stutters during a game: the game is taking all of the graphics card. Cap its frame rate a little so the encoder has room.',
            'Odd behaviour after an update: quit Discord from the tray, then delete only the Cache, Code Cache and GPUCache folders in %AppData%\\discord. Your login and settings stay.',
            'Voice lag only in Discord: set a Region Override in the channel settings.',
            'Switch what you share mid-stream with “Change windows” instead of stopping.',
            'Right-click someone to raise their volume up to 200%.',
            'Press Ctrl+K to jump to any server or chat.',
            'Never run a command or file a stranger sends: account theft often starts that way.'
        ]
    },
    {
        id: 'telegram',
        category: 'chat',
        name: 'Telegram',
        tier: 'A-',
        price: 'Free',
        url: 'https://desktop.telegram.org/',
        verdict: 'Fast and light; remember normal chats are not end-to-end encrypted.',
        good: ['Native and quick', 'Large files and good sync'],
        bad: ['Only Secret Chats are end to end encrypted'],
        settings: () => [
            ['Two-step verification', 'On'],
            ['Phone number visibility', 'Nobody'],
            ['Who can add me to groups', 'My contacts'],
            ['Automatic media download', 'Off or small files only'],
            ['Launch at startup', 'Off']
        ],
        tips: ['Check Devices in settings and end sessions you do not recognise.']
    },
    {
        id: 'signal',
        category: 'chat',
        name: 'Signal',
        tier: 'S',
        price: 'Free, open source',
        url: 'https://signal.org/download/',
        verdict: 'The private choice: everything is end-to-end encrypted.',
        good: ['Encrypted by default', 'No ads or tracking'],
        bad: ['Fewer of your contacts may use it'],
        settings: () => [
            ['Registration Lock (on the phone)', 'On'],
            ['Notification content', 'Name only'],
            ['Default disappearing messages', 'Your choice'],
            ['Screen lock', 'On']
        ],
        tips: ['Verify safety numbers for sensitive contacts.']
    },
    {
        id: 'steam',
        category: 'launchers',
        name: 'Steam',
        tier: 'S',
        price: 'Free',
        url: 'https://store.steampowered.com/about/',
        verdict: 'The best launcher; a few switches make it much lighter.',
        good: ['Features, mods and refunds', 'Works well on Linux through Proton'],
        bad: ['Pop-up offers and a heavy web view'],
        settings: hw => [
            ['Interface: run when computer starts', 'Off'],
            ['Interface: marketing pop-ups', 'Off'],
            ['Library: Low Performance Mode', 'On'],
            ['Downloads: shader pre-caching', 'On', 'Less stutter in games.'],
            ['Downloads: allow during gameplay', 'Off'],
            ['Friends: sign in at start', 'Off'],
            ['Security: Steam Guard mobile', 'On'],
            ...when(hw.os === 'linux', [
                'Compatibility: Steam Play for all titles',
                'On',
                'Runs Windows games through Proton.'
            ])
        ],
        tips: ['Verify integrity of game files fixes many crashes.', 'Check ProtonDB before buying for Linux.']
    },
    {
        id: 'epic',
        category: 'launchers',
        name: 'Epic Games Launcher',
        tier: 'B',
        price: 'Free',
        url: 'https://store.epicgames.com/download',
        verdict: 'Worth it for free games and exclusives; keep it closed otherwise.',
        good: ['Free games every week'],
        bad: ['Slow and uses CPU when idle', 'No native Linux version'],
        settings: () => [
            ['Run when computer starts', 'Off'],
            ['Minimise to system tray', 'Off', 'So closing really closes it.'],
            ['Cloud saves', 'On'],
            ['Two-factor authentication', 'On']
        ],
        tips: ['Heroic Games Launcher is a lighter open-source alternative.']
    },
    {
        id: 'battlenet',
        category: 'launchers',
        name: 'Battle.net',
        tier: 'B+',
        price: 'Free',
        url: 'https://download.battle.net/',
        verdict: 'Only for Blizzard games; set it to get out of the way.',
        good: ['Fast patching'],
        bad: ['Windows and Mac only'],
        settings: () => [
            ['Launch on startup', 'Off'],
            ['When a game launches', 'Exit Battle.net completely'],
            ['Background downloads while gaming', 'Off'],
            ['Authenticator', 'On']
        ],
        tips: ['Scan and Repair fixes most update errors.']
    },
    {
        id: 'obs',
        category: 'recording',
        name: 'OBS Studio',
        tier: 'S+',
        price: 'Free, open source',
        url: 'https://obsproject.com/',
        verdict:
            'The standard for recording and streaming, once the encoder and capture source match your graphics card.',
        good: ['Everything is configurable', 'Hardware encoding costs little performance'],
        bad: [
            'Output defaults to Simple mode',
            'A learning curve for scenes',
            'Black capture on laptops with two graphics chips'
        ],
        facts: [
            ['Windows capture', 'Game Capture'],
            ['Linux capture', 'PipeWire, not Game Capture'],
            ['Best encoder', 'The hardware one']
        ],
        warnings: hw => [
            ...warnIf(hw.os === 'linux', [
                'There is no Game Capture on Linux: use the PipeWire screen or window capture, or the obs-vkcapture plugin for games.',
                'warn'
            ]),
            ...warnIf(hw.os === 'macos', [
                'Use the Apple VideoToolbox encoder. System sound capture is built in on recent versions of OBS; older ones need a plugin.',
                'info'
            ]),
            ...warnIf(hw.gpu === 'intel', [
                'On integrated graphics the game and the encoder share memory and power: record at 720p and 30 FPS if frames drop.',
                'warn'
            ]),
            ...warnIf(lowRam(hw), [
                'Close the browser while recording, and never use the processor encoder (x264) on a weak PC.',
                'warn'
            ])
        ],
        settings: hw => [
            ...group('Output (Settings ➔ Output ➔ Advanced)', [
                ['Output mode', 'Advanced'],
                ['Encoder', hw.os === 'macos' ? 'Apple VideoToolbox (hardware)' : encoder(hw.gpu)],
                ...ENCODER_ROWS[hw.gpu],
                ['Recording rate control', 'CQP 18–22', 'Quality stays constant.'],
                ['Streaming rate control', 'CBR, within your platform’s limit'],
                ['Keyframe interval', '2 seconds'],
                ['Recording format', 'Hybrid MP4 or MKV', 'A crash doesn’t lose the file.']
            ]),
            ...group('Video', [
                ['Base canvas', 'Your monitor’s resolution'],
                ['Output resolution', hw.gpu === 'intel' || lowRam(hw) ? '1280 x 720' : '1920 x 1080'],
                ['Downscale filter', 'Lanczos', 'Bicubic if your PC struggles.'],
                ['FPS', hw.gpu === 'intel' ? '30' : '60']
            ]),
            ...group('Audio', [
                ['Sample rate', '48 kHz'],
                [
                    'Microphone filter',
                    hw.gpu === 'nvidia'
                        ? 'RNNoise, or NVIDIA Broadcast on an RTX card'
                        : 'Noise suppression (RNNoise) plus a limiter'
                ],
                [
                    'Separate tracks',
                    'Microphone on its own track',
                    'Lets you fix voice and game volume separately when editing.'
                ]
            ]),
            ...group('Capture and system', [
                ['Game source', 'Game Capture, not Display Capture'],
                ['Capture third-party overlays', 'Off'],
                ['Process priority (Advanced)', 'Above normal'],
                ['Replay buffer', 'On', 'Saves the last moments with a hotkey.'],
                ...when(
                    hw.os === 'windows',
                    ['Run as administrator', 'On', 'Keeps frames steady when a game maxes the graphics card.'],
                    [
                        'Graphics preference for OBS',
                        'The same GPU as the game',
                        'On a laptop with two chips, a mismatch is the usual cause of a black Game Capture.'
                    ]
                )
            ])
        ],
        tips: [
            'Do a test recording and open Stats: dropped or skipped frames tell you what to lower.',
            'Black Game Capture: run OBS and the game on the same graphics chip, or run both as administrator.',
            'Turn off the preview window when you don’t need it to save graphics load.',
            'Record in hybrid MP4 or MKV, then remux, so a crash never loses a recording.',
            'Add a noise suppression filter and a limiter on the microphone so shouts don’t clip.'
        ]
    },
    {
        id: 'sharex',
        category: 'recording',
        name: 'ShareX',
        tier: 'S',
        price: 'Free, open source',
        url: 'https://getsharex.com/',
        verdict: 'The most capable screenshot tool on Windows.',
        good: ['Region, scrolling, OCR and short clips'],
        bad: ['Windows only', 'Can upload automatically if set up that way'],
        settings: () => [
            ['After capture tasks', 'Copy to clipboard and save'],
            ['After upload and auto upload', 'Off', 'So screenshots stay on your PC.'],
            ['Hotkeys', 'Region capture on one key']
        ],
        tips: ['The pixelate tool hides private text before you share.']
    },
    {
        id: 'vlc',
        category: 'media',
        name: 'VLC',
        tier: 'A',
        price: 'Free, open source',
        url: 'https://www.videolan.org/vlc/',
        verdict: 'Plays anything with no setup.',
        good: ['Every format and platform'],
        bad: ['Picture quality is behind mpv', 'Dated interface'],
        settings: () => [
            ['Input / Codecs: hardware-accelerated decoding', 'Automatic'],
            ['Interface: allow metadata network access', 'Off'],
            ['Interface: only one instance', 'On'],
            ['Interface: continue playback', 'Always']
        ],
        tips: ['Press E to step one frame, G and H to shift subtitle timing.']
    },
    {
        id: 'mpv',
        category: 'media',
        name: 'mpv',
        tier: 'S+',
        price: 'Free, open source',
        url: 'https://mpv.io/',
        verdict:
            'The best picture quality and the engine inside IINA and other players, configured with a text file instead of menus.',
        good: [
            'Superb scaling, colour and HDR handling',
            'Tiny, scriptable, and plays everything',
            'No codec pack ever needed'
        ],
        bad: [
            'No settings window: you edit mpv.conf',
            'Minimal on-screen controls without a script',
            'Not for people who want menus'
        ],
        settings: hw => [
            ['mpv.conf from below', 'Saved in the mpv folder', 'On Windows: %APPDATA%\\mpv\\mpv.conf.'],
            [
                'Hardware decoding',
                hw.gpu === 'nvidia' ? 'auto-safe (NVDEC)' : 'auto-safe',
                'The safe mode skips decoders that misbehave.'
            ],
            ['Video output', 'gpu-next', 'The newer renderer, with better HDR.'],
            ['Smooth motion (interpolation)', 'Off, unless you like it', 'It changes the film look.'],
            ['Resume where you left off', 'On']
        ],
        tips: [
            'Press Shift+I for decoding statistics.',
            'Press I to see the live codec, bitrate and dropped frames.',
            'mpv.net adds a Windows interface if you want menus.',
            'You don’t need K-Lite or any codec pack with mpv.'
        ],
        config: {
            title: 'mpv.conf',
            code: 'profile=high-quality\nvo=gpu-next\nhwdec=auto-safe\nvideo-sync=display-resample\nsub-auto=fuzzy\nscreenshot-format=png\nsave-position-on-quit=yes'
        }
    },
    {
        id: 'resolve',
        category: 'video',
        name: 'DaVinci Resolve',
        tier: 'S',
        price: 'Free, or Studio',
        url: 'https://www.blackmagicdesign.com/products/davinciresolve',
        verdict: 'Professional editing and colour for free, if the PC can carry it.',
        good: ['Editing, colour, effects and audio in one'],
        bad: ['Wants a strong GPU and 16 GB or more', 'Free version lacks some codecs'],
        settings: hw => [
            ['GPU processing mode', hw.gpu === 'nvidia' ? 'CUDA' : hw.gpu === 'unknown' ? 'Auto' : 'OpenCL or Auto'],
            ['Proxy media for 4K', 'On'],
            ['Render cache', 'Smart'],
            ['Cache and media drive', 'A fast SSD'],
            ['Live save and project backups', 'On'],
            ...when(hw.ram > 0 && hw.ram < 16, [
                'Timeline resolution',
                '1080p',
                'Your memory is below what Resolve likes.'
            ])
        ],
        tips: ['Check the supported codecs before recording footage for the free version.']
    },
    {
        id: 'blender',
        category: 'images',
        name: 'Blender',
        tier: 'S+',
        price: 'Free, open source',
        url: 'https://www.blender.org/download/',
        verdict: 'A full 3D suite; set the render device first.',
        good: ['Modelling, animation, rendering and video', 'Huge learning material'],
        bad: ['Steep at first'],
        settings: hw => [
            [
                'Cycles render device',
                { nvidia: 'OptiX', amd: 'HIP', intel: 'oneAPI', unknown: 'Your GPU, not CPU' }[hw.gpu]
            ],
            ['Viewport and render denoising', 'On'],
            ['Auto save', 'On, every 2 minutes'],
            ['Undo steps', hw.ram >= 32 ? '64' : '32']
        ],
        tips: ['F3 searches every command.']
    },
    {
        id: 'gimp',
        category: 'images',
        name: 'GIMP',
        tier: 'B+',
        price: 'Free, open source',
        url: 'https://www.gimp.org/downloads/',
        verdict: 'Capable free image editing with its own way of doing things.',
        good: ['Layers, scripting and plugins'],
        bad: ['Interface takes getting used to'],
        settings: hw => [
            ['Tile cache size', hw.ram >= 32 ? '16 GB' : hw.ram >= 16 ? '8 GB' : 'Half your memory'],
            ['Swap folder', 'On an SSD'],
            ['Single-window mode', 'On']
        ],
        tips: ['Press / to search all actions.']
    },
    {
        id: 'powertoys',
        category: 'utilities',
        name: 'PowerToys',
        tier: 'S',
        price: 'Free, open source',
        url: 'https://learn.microsoft.com/windows/powertoys/',
        verdict: 'The tools Windows should have had.',
        good: ['Window layouts, launcher, renaming, OCR'],
        bad: ['Windows only', 'Everything on at once adds clutter'],
        settings: () => [
            ['Modules you do not use', 'Off'],
            ['FancyZones', 'On, with your layout'],
            ['Run at startup', 'On', 'The shortcuts only work while it runs.']
        ],
        tips: ['Win+Shift+T copies text out of any picture.', 'Win+Ctrl+T keeps a window on top.']
    },
    {
        id: 'everything',
        category: 'utilities',
        name: 'Everything',
        tier: 'S+',
        price: 'Free',
        url: 'https://www.voidtools.com/',
        verdict: 'Finds any file by name instantly.',
        good: ['Instant and tiny'],
        bad: ['Windows only', 'Names, not contents, by default'],
        settings: () => [
            ['Everything Service', 'Installed', 'No administrator prompt each start.'],
            ['Start with Windows', 'On'],
            ['Content indexing', 'Off'],
            ['HTTP and ETP servers', 'Off']
        ],
        tips: ['Type ext:pdf or size:>1gb to filter.']
    },
    {
        id: '7zip',
        category: 'utilities',
        name: '7-Zip',
        tier: 'A',
        price: 'Free, open source',
        url: 'https://www.7-zip.org/',
        verdict: 'Small, trusted archiving.',
        good: ['Opens nearly every archive'],
        bad: ['Old-fashioned look', 'Does not update itself'],
        settings: () => [
            ['Context menu: cascaded 7-Zip menu', 'On'],
            ['Format for sharing', 'zip'],
            ['Format for smallest size', '7z, Ultra'],
            ['Encrypt file names for private archives', 'On']
        ],
        tips: ['Update it by hand now and then: old versions have had security holes.']
    },
    {
        id: 'bitwarden',
        category: 'passwords',
        name: 'Bitwarden',
        tier: 'S+',
        price: 'Free, or Premium',
        url: 'https://bitwarden.com/download/',
        verdict: 'The best all-round choice: open source, everywhere, generous free tier.',
        good: ['All devices sync for free', 'Audited and open'],
        bad: ['Plainer than paid rivals'],
        settings: () => [
            ['Two-step login', 'On'],
            ['Master password', 'Long passphrase, used nowhere else'],
            ['Recovery code', 'Written down offline'],
            ['Vault timeout', '15 minutes or on lock'],
            ['Clear clipboard', '30 seconds'],
            ['Auto-fill on page load', 'Off']
        ],
        tips: ['Run the exposed and reused password reports.']
    },
    {
        id: '1password',
        category: 'passwords',
        name: '1Password',
        tier: 'A',
        price: 'Subscription',
        url: 'https://1password.com/downloads',
        verdict: 'The most polished, at a price.',
        good: ['Excellent autofill and passkeys', 'SSH keys for developers'],
        bad: ['No free tier'],
        settings: () => [
            ['Two-factor authentication', 'On'],
            ['Emergency Kit', 'Printed and stored safely'],
            ['Auto-lock', 'After a few minutes'],
            ['Watchtower alerts', 'On']
        ],
        tips: ['The SSH agent keeps private keys out of files.']
    },
    {
        id: 'keepassxc',
        category: 'passwords',
        name: 'KeePassXC',
        tier: 'A-',
        price: 'Free, open source',
        url: 'https://keepassxc.org/download/',
        verdict: 'Fully offline: you own the file, and the backups.',
        good: ['No account or cloud', 'Strong encryption'],
        bad: ['You must sync and back up yourself'],
        settings: () => [
            ['Database backup before saving', 'On'],
            ['Lock after inactivity', 'On'],
            ['Clear clipboard', '30 seconds'],
            ['Copies of the database', 'At least two places']
        ],
        tips: ['Losing the file or master password loses everything.']
    }
];

/** Where programs can't run, and what they need to run comfortably. */
const REQUIREMENTS: Record<string, Pick<App, 'os' | 'minRam'>> = {
    sharex: { os: ['windows'] },
    powertoys: { os: ['windows'] },
    everything: { os: ['windows'] },
    battlenet: { os: ['windows', 'macos'] },
    epic: { os: ['windows', 'macos'] },
    'apple-music': { os: ['windows', 'macos'] },
    foobar2000: { os: ['windows', 'macos'] },
    resolve: { minRam: 16 },
    blender: { minRam: 16 },
    jetbrains: { minRam: 16 },
    cursor: { minRam: 8 }
};

const LOW_GPU: Record<string, string> = {
    resolve:
        'Resolve leans on the graphics card: integrated graphics will be slow, and some effects may not run at all.',
    blender:
        'Integrated graphics render far slower than a dedicated card: set Cycles to your processor if the GPU option fails.'
};

/** Who actually uses the programs written before the "who uses it" line existed. */
const USED_BY: Record<string, string> = {
    neovim: 'Terminal-first developers and sysadmins who want an editor that starts instantly over SSH.',
    zed: 'Developers who want an editor that is fast and collaborative, mostly on Mac and Linux.',
    vscode: 'Most developers: it led the 2025 Stack Overflow survey by a wide margin.',
    cursor: 'Developers who work with AI help all day.',
    jetbrains: 'Professionals in Java, Kotlin, Python and C++ who want deep refactoring.',
    firefox: 'Developers and privacy-minded users who accept a little tweaking.',
    brave: 'People who want Chrome’s compatibility with blocking out of the box.',
    chrome: 'Most of the world, and every web developer for testing.',
    edge: 'Windows users who keep the built-in browser.',
    spotify: 'The largest music audience, and anyone who wants discovery.',
    'apple-music': 'Apple device owners who care about lossless.',
    tidal: 'Listeners who want hi-res and a good DAC.',
    foobar2000: 'Audiophiles and people with large local collections.',
    discord: 'Gaming communities, and a lot of open-source projects.',
    telegram: 'Large public groups and channels.',
    signal: 'Security professionals, journalists and privacy-minded people.',
    steam: 'Nearly every PC gamer.',
    epic: 'Players who want the free weekly games and Epic exclusives.',
    battlenet: 'Players of Blizzard games.',
    obs: 'Nearly all streamers and many YouTubers: it is the standard.',
    sharex: 'People who capture screens all day, from support staff to bloggers.',
    vlc: 'Everyone who needs a player that just works.',
    mpv: 'Enthusiasts, developers and encoders who want the best picture and control.',
    resolve: 'Colourists on Hollywood films, and a growing share of YouTubers.',
    blender: 'Hobbyists, indie studios and a growing number of professionals.',
    gimp: 'Linux users and anyone wanting a free Photoshop alternative.',
    powertoys: 'Windows power users.',
    everything: 'Anyone who loses files: it is what sysadmins install first.',
    '7zip': 'Nearly everyone who unpacks archives on Windows.',
    bitwarden: 'Security professionals and families: it is the most commonly recommended.',
    '1password': 'Teams and people who want the smoothest experience.',
    keepassxc: 'People who want no cloud at all.'
};

export const APPS: App[] = [
    ...EDITORS,
    ...MORE_EDITORS,
    ...GAMES,
    ...OTHERS,
    ...MORE_BROWSERS,
    ...MORE_CHAT,
    ...MORE_PASSWORDS,
    ...MORE_MUSIC,
    ...MORE_MEDIA,
    ...MORE_RECORDING,
    ...VIDEO_EDITORS,
    ...IMAGE_APPS,
    ...AUDIO_APPS,
    ...MORE_LAUNCHERS,
    ...MORE_UTILITIES,
    ...CLEANERS,
    ...NOTES
].map(app => {
    const lowGpu = LOW_GPU[app.id];
    const warnings = app.warnings;
    return {
        ...app,
        ...(USED_BY[app.id] ? { usedBy: USED_BY[app.id] } : {}),
        ...REQUIREMENTS[app.id],
        ...(lowGpu
            ? {
                  warnings: (hw: Hardware): Warning[] => [
                      ...warnIf(hw.gpu === 'intel', [lowGpu, 'warn']),
                      ...(warnings?.(hw) ?? [])
                  ]
              }
            : {})
    };
});
