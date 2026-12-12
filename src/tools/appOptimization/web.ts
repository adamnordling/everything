// Browsers, chat and password managers beyond the first few.
import type { App } from './apps';

export const MORE_BROWSERS: App[] = [
    {
        id: 'librewolf',
        category: 'browsers',
        name: 'LibreWolf',
        tier: 'A',
        price: 'Free, open source',
        url: 'https://librewolf.net/',
        verdict:
            'Firefox with the privacy hardening already applied and uBlock Origin installed. Some sites break because of it.',
        usedBy: 'Privacy-minded people who want Firefox hardened without maintaining the settings themselves.',
        good: ['Hardened defaults, no telemetry', 'Full uBlock Origin', 'Regular Firefox updates'],
        bad: [
            'Anti-fingerprinting breaks some sites and sets your time zone to UTC',
            'Cookies clear on exit, so you are signed out',
            'WebGL is off, which breaks maps and some games'
        ],
        settings: () => [
            ['Sites that break', 'Add an exception, not a full reset', 'Click the shield or padlock for that site.'],
            ['Clear cookies on exit', 'Off if you hate signing in again', 'Settings ➔ Privacy.'],
            [
                'WebGL',
                'Enable only for sites that need it',
                'The privacy.resistFingerprinting and WebGL settings are in about:config.'
            ],
            ['Sync', 'Set up Firefox Sync only if you want it', 'It is not enabled by default.']
        ],
        tips: [
            'If a site is broken, test it in a private window with extensions off before changing anything.',
            'Updates come a little after Firefox, so security fixes are slightly delayed.'
        ]
    },
    {
        id: 'mullvad',
        category: 'browsers',
        name: 'Mullvad Browser',
        tier: 'A-',
        price: 'Free, open source',
        url: 'https://mullvad.net/browser',
        verdict:
            'Made with the Tor Project: Tor Browser’s anti-fingerprinting without the Tor network. It makes every user look the same.',
        usedBy: 'People who fear tracking by fingerprint and use a VPN, without wanting Tor’s speed loss.',
        good: [
            'Strong fingerprint resistance',
            'No history, cookies or cache kept after closing',
            'Works with any VPN'
        ],
        bad: [
            'Everything is private mode: you sign in again each time',
            'No sync, and extensions change your fingerprint',
            'Not anonymous without a VPN'
        ],
        settings: () => [
            ['Security level', 'Standard, or Safer for risky sites', 'Shield icon in the toolbar.'],
            ['Window size', 'Don’t maximise', 'Letterboxing keeps the size the same as other users’.'],
            ['Extra extensions', 'None', 'Each one makes you easier to pick out.'],
            ['VPN', 'On', 'Hides your address: the browser alone does not.']
        ],
        tips: [
            'Use it for browsing you want separate, and a normal browser for accounts.',
            'Passwords: use a password manager, not the browser.'
        ]
    },
    {
        id: 'vivaldi',
        category: 'browsers',
        name: 'Vivaldi',
        tier: 'A-',
        price: 'Free',
        url: 'https://vivaldi.com/',
        verdict:
            'The most customisable Chromium browser, with a built-in blocker, tab stacks, notes and mail. It can’t run the full uBlock Origin.',
        usedBy: 'Power users who want to arrange the browser itself.',
        good: [
            'Vertical tabs, tab stacks and tiling',
            'Built-in ad and tracker blocker',
            'Notes, mail, calendar and feeds inside'
        ],
        bad: ['Interface is not open source', 'Chromium: no full uBlock Origin', 'Many options take time to learn'],
        settings: () => [
            ['Tracker and ad blocker', 'Block trackers and ads'],
            ['Search suggestions', 'Off', 'Stops keystrokes going to the search engine as you type.'],
            ['Hibernate background tabs', 'On'],
            ['Usage statistics and crash reports', 'Off'],
            ['Tabs', 'Vertical or stacked, as you like', 'Settings ➔ Tabs.']
        ],
        tips: ['Press F2 for the quick command search.', 'Tab tiling shows two pages side by side.']
    },
    {
        id: 'zen',
        category: 'browsers',
        name: 'Zen',
        tier: 'B+',
        price: 'Free, open source',
        url: 'https://zen-browser.app/',
        verdict:
            'A young Firefox-based browser with vertical tabs, workspaces and split view. Promising but newer than the rest.',
        usedBy: 'People who like Arc-style vertical tabs and want a Firefox engine.',
        good: [
            'Vertical tabs, workspaces and split view',
            'Runs the full uBlock Origin',
            'Firefox engine and extensions'
        ],
        bad: ['A young, fast-moving project', 'Updates may lag Firefox’s security fixes', 'Smaller team'],
        settings: () => [
            ['uBlock Origin', 'Installed'],
            ['Enhanced Tracking Protection', 'Strict'],
            ['Telemetry', 'Off'],
            ['Workspaces', 'One per context (work, personal)']
        ],
        tips: ['Check how quickly it adopts Firefox’s security updates before using it for everything.']
    },
    {
        id: 'tor',
        category: 'browsers',
        name: 'Tor Browser',
        tier: 'B+',
        price: 'Free, open source',
        url: 'https://www.torproject.org/download/',
        verdict:
            'For real anonymity, not speed. It sends traffic through three relays, so it is slow and some sites block it.',
        usedBy: 'Journalists, researchers and anyone whose safety depends on staying anonymous.',
        good: ['The strongest anonymity of any browser', 'Resists fingerprinting', 'Reaches .onion sites'],
        bad: ['Slow', 'Many sites block or challenge it', 'Won’t help if you log in to your own accounts'],
        settings: () => [
            ['Security level', 'Safer or Safest if you can accept broken sites'],
            ['Window size', 'Leave at the default', 'Maximising makes you easier to identify.'],
            ['Logging in to personal accounts', 'Don’t', 'It ties the session to you.'],
            ['Torrents and plug-ins', 'Never', 'They can leak your real address.']
        ],
        tips: ['Use New Identity to reset everything between tasks.', 'Download only from the Tor Project’s own site.']
    },
    {
        id: 'opera',
        category: 'browsers',
        name: 'Opera',
        tier: 'B-',
        price: 'Free',
        url: 'https://www.opera.com/',
        verdict:
            'A feature-rich Chromium browser with a built-in VPN and blocker. Ownership and promotions make it hard to recommend.',
        usedBy: 'People who like its sidebar and built-in extras.',
        good: ['Built-in ad blocker and sidebar messengers', 'Free browser VPN', 'Gaming browser (GX) with limits'],
        bad: [
            'Majority owned by a Chinese consortium, and its parent’s loan apps drew criticism in 2020',
            'The “VPN” only covers browser traffic',
            'Chromium: no full uBlock Origin'
        ],
        settings: () => [
            ['Ad blocker', 'On'],
            ['Promotional bookmarks and sidebar items', 'Remove'],
            ['Usage statistics and ad personalisation', 'Off'],
            ['Browser VPN', 'Treat as a proxy', 'It protects the browser, not the whole PC.']
        ],
        tips: ['If you want blocking, Firefox with uBlock Origin or Brave does it with fewer questions.']
    }
];

export const MORE_CHAT: App[] = [
    {
        id: 'whatsapp',
        category: 'chat',
        name: 'WhatsApp',
        tier: 'A-',
        price: 'Free',
        url: 'https://www.whatsapp.com/download',
        verdict:
            'Encrypted by default for messages and calls, and used by almost everyone. Meta still sees who you talk to.',
        usedBy: 'Nearly everyone outside a few countries: it is the default for family and groups.',
        good: ['End-to-end encrypted by default', 'Everyone has it', 'Works well on desktop and phone'],
        bad: ['Metadata goes to Meta', 'Requires a phone number', 'Backups are not encrypted unless you turn it on'],
        settings: () => [
            ['Two-step verification', 'On'],
            ['End-to-end encrypted backup', 'On', 'Otherwise cloud backups aren’t protected the same way.'],
            ['Last seen, profile photo and about', 'My contacts'],
            ['Add me to groups', 'My contacts'],
            ['Silence unknown callers', 'On'],
            ['Automatic media download', 'Off or Wi-Fi only']
        ],
        tips: [
            'Disappearing messages are per chat: set a default in privacy settings.',
            'Linked devices list shows where you are signed in: remove old ones.'
        ]
    },
    {
        id: 'slack',
        category: 'chat',
        name: 'Slack',
        tier: 'B+',
        price: 'Free tier, then per user',
        url: 'https://slack.com/downloads',
        verdict: 'The standard for company chat. Heavy for what it does, and the free plan limits history.',
        usedBy: 'Companies and open-source communities.',
        good: ['Channels, threads and integrations', 'Excellent search', 'Huddles for quick calls'],
        bad: ['Memory hungry', 'Free plan limits message history', 'Notifications are loud by default'],
        settings: () => [
            ['Launch app on login', 'Off'],
            ['Notifications', 'Direct messages and mentions only'],
            ['Do not disturb schedule', 'Set it'],
            ['Hardware acceleration', 'On; off if the window flickers or goes blank'],
            ['Mute channels you only skim', 'Yes']
        ],
        tips: [
            'Ctrl+K opens the quick switcher.',
            'Use /remind for follow-ups.',
            'Quit it fully when off work: closing the window keeps it running.'
        ]
    },
    {
        id: 'teams',
        category: 'chat',
        name: 'Microsoft Teams',
        tier: 'B-',
        price: 'Free tier, or with Microsoft 365',
        url: 'https://www.microsoft.com/microsoft-teams/download-app',
        verdict: 'Fine if your company chose it. Heavier and clumsier than the rest for everyday chat.',
        usedBy: 'Companies that already pay for Microsoft 365.',
        good: ['Meetings, files and calendar together', 'Integrates with Office', 'Single sign-in at work'],
        bad: ['Heavy on memory', 'Cluttered interface', 'Notification overload'],
        settings: () => [
            ['Auto-start application', 'Off'],
            ['Notifications', 'Banner for mentions and chats only'],
            ['Meetings: turn off camera and mic when joining', 'On'],
            ['Register Teams as the chat app for Office', 'Off if you do not want it']
        ],
        tips: ['The new Teams is lighter than the classic version: use it.', 'Quit from the tray to free its memory.']
    },
    {
        id: 'element',
        category: 'chat',
        name: 'Element',
        tier: 'B+',
        price: 'Free, open source',
        url: 'https://element.io/download',
        verdict: 'The main app for Matrix, an open network you can self-host. Private, but rougher than the others.',
        usedBy: 'Open-source communities, governments and people who want to run their own chat server.',
        good: ['Open, decentralised network', 'End-to-end encryption', 'Can be self-hosted'],
        bad: ['Setup of keys and sessions confuses new users', 'Fewer friends use it', 'Slower than Signal'],
        settings: () => [
            ['Recovery key', 'Saved offline', 'Without it you lose old encrypted messages.'],
            ['Verify your other sessions', 'Yes', 'Cross-signing keeps the encryption trustworthy.'],
            ['Message previews in notifications', 'Off'],
            ['Server', 'matrix.org or your own', 'The busiest public server can be slow.']
        ],
        tips: [
            'Save the recovery key before you do anything else.',
            'Bridges can connect Discord, Telegram and others, but they weaken encryption.'
        ]
    },
    {
        id: 'zoom',
        category: 'chat',
        name: 'Zoom',
        tier: 'B',
        price: 'Free tier with 40-minute limit',
        url: 'https://zoom.us/download',
        verdict: 'Reliable video meetings with good quality. Chat is an afterthought.',
        usedBy: 'Schools, companies and anyone who has to join a meeting.',
        good: ['Dependable video and screen sharing', 'Works on every device', 'Good noise handling'],
        bad: ['Free meetings stop after 40 minutes', 'Bundles extras you may not want', 'Weak as a chat app'],
        settings: hw => [
            ['Mute microphone when joining', 'On'],
            ['Turn off video when joining', 'On if you want to choose when'],
            ['Touch up my appearance', 'Off', 'Costs processor power on a weak PC.'],
            ['Hardware acceleration for video', hw.gpu === 'unknown' ? 'Try on' : 'On'],
            ['Background noise suppression', 'Auto']
        ],
        tips: ['Share a window rather than the whole screen.', 'A wired connection fixes most freezing.']
    },
    {
        id: 'mumble',
        category: 'chat',
        name: 'Mumble',
        tier: 'B+',
        price: 'Free, open source',
        url: 'https://www.mumble.info/',
        verdict:
            'Low-latency voice for groups who want to run their own server. Plain, but excellent audio and little CPU use.',
        usedBy: 'Gaming communities and teams that want voice without a company in the middle.',
        good: [
            'Very low latency and light on resources',
            'Positional audio in some games',
            'Self-hosted and open source'
        ],
        bad: ['Someone has to run the server', 'Dated interface', 'No text-chat polish'],
        settings: () => [
            ['Transmission', 'Push to talk, or voice activity after tuning'],
            ['Audio wizard', 'Run it once', 'Sets input volume and echo cancellation.'],
            ['Opus codec bitrate', '40–72 kbit/s', 'More is rarely audible.'],
            ['Positional audio', 'On for games that support it']
        ],
        tips: ['Run the audio wizard after changing microphones.']
    }
];

export const MORE_PASSWORDS: App[] = [
    {
        id: 'proton-pass',
        category: 'passwords',
        name: 'Proton Pass',
        tier: 'A',
        price: 'Free, or Plus',
        url: 'https://proton.me/pass',
        verdict:
            'Open source and audited, from a company with a privacy record. Younger than Bitwarden, with fewer power-user features.',
        usedBy: 'People who already use Proton Mail or VPN.',
        good: ['Open source and independently audited', 'Built-in hide-my-email aliases', 'Free tier is usable'],
        bad: ['Younger product', 'Fewer advanced features', 'Best value inside Proton’s bundle'],
        settings: () => [
            ['Two-factor authentication', 'On'],
            ['Alias for each new signup', 'On', 'Keeps your real address out of leaks.'],
            ['Auto-lock', '15 minutes or less'],
            ['Clear clipboard', '30 seconds']
        ],
        tips: ['Aliases let you shut off one site’s spam without changing your address.']
    },
    {
        id: 'dashlane',
        category: 'passwords',
        name: 'Dashlane',
        tier: 'B+',
        price: 'Free (one device), or paid',
        url: 'https://www.dashlane.com/',
        verdict: 'Polished and secure, but the free plan is limited and the paid plan costs more than Bitwarden.',
        usedBy: 'People who want a simple, guided password manager and don’t mind paying.',
        good: ['Easy to use', 'Dark-web monitoring', 'Passkey support'],
        bad: ['Free plan limited', 'Pricey', 'Closed source'],
        settings: () => [
            ['Two-factor authentication', 'On'],
            ['Auto-lock', 'On'],
            ['Dark web alerts', 'On'],
            ['Clear clipboard', '30 seconds']
        ],
        tips: ['Check the password health score after importing.']
    },
    {
        id: 'nordpass',
        category: 'passwords',
        name: 'NordPass',
        tier: 'B+',
        price: 'Free, or paid',
        url: 'https://nordpass.com/',
        verdict:
            'Decent value and simple, with a strong cipher. Closed source and younger than 1Password or Bitwarden.',
        usedBy: 'Existing Nord customers and people who value a simple interface.',
        good: ['Simple interface', 'Good price in bundles', 'XChaCha20 encryption'],
        bad: ['Closed source', 'Free plan limited', 'Smaller track record'],
        settings: () => [
            ['Two-factor authentication', 'On'],
            ['Auto-lock', 'On'],
            ['Data breach scanner', 'On'],
            ['Clear clipboard', '30 seconds']
        ],
        tips: ['Export a backup before switching away.']
    },
    {
        id: 'apple-passwords',
        category: 'passwords',
        name: 'Apple Passwords',
        tier: 'B+',
        price: 'Free with an Apple device',
        url: 'https://support.apple.com/passwords',
        verdict: 'Free and integrated on iPhone and Mac. A good start, and weak if you also use other platforms.',
        usedBy: 'People entirely in Apple’s ecosystem.',
        good: ['Built in and free', 'Passkeys and verification codes', 'Autofill that just works on Apple devices'],
        bad: ['Windows support is basic', 'No Linux or Android support', 'Sharing and import tools are limited'],
        os: ['macos', 'windows'],
        settings: () => [
            ['Verification codes', 'In the app', 'Replaces a separate authenticator.'],
            ['Passkeys', 'Use where offered'],
            ['Security recommendations', 'Check and fix']
        ],
        tips: ['Export a backup now and then to a safe place.']
    },
    {
        id: 'vaultwarden',
        category: 'passwords',
        name: 'Vaultwarden',
        tier: 'A-',
        price: 'Free, self-hosted',
        url: 'https://github.com/dani-garcia/vaultwarden',
        verdict:
            'A light, unofficial Bitwarden-compatible server you run yourself. Full control, and full responsibility.',
        usedBy: 'Home-lab users who want Bitwarden clients with their own server.',
        good: ['Runs on a small server', 'Works with Bitwarden apps', 'Your data stays with you'],
        bad: [
            'Unofficial: not made by Bitwarden',
            'You maintain updates and backups',
            'A misconfigured server can expose your vault'
        ],
        settings: () => [
            ['HTTPS', 'Required'],
            ['Admin page', 'Off or protected'],
            ['Open signups', 'Off'],
            ['Backups', 'Automatic, tested']
        ],
        tips: ['Test restoring a backup before you rely on it.', 'Never put the admin page on the open internet.']
    },
    {
        id: 'lastpass',
        category: 'passwords',
        name: 'LastPass',
        tier: 'C',
        price: 'Free, or paid',
        url: 'https://www.lastpass.com/',
        verdict:
            'Not recommended. A 2022 breach copied customers’ encrypted vaults, and weak master passwords were later cracked.',
        usedBy: 'Mostly people who haven’t switched yet.',
        good: ['Easy to use', 'Many integrations'],
        bad: [
            'Customers’ vaults were stolen in 2022',
            'Some vault data, like website addresses, wasn’t encrypted',
            'Trust is damaged'
        ],
        settings: () => [
            ['If you still use it', 'Plan a move', 'Export, import into another manager, then delete the vault.'],
            ['Change important passwords', 'Yes', 'Start with email, bank and anything with money.'],
            ['Two-factor authentication', 'On']
        ],
        tips: ['Switching to Bitwarden or 1Password takes under an hour.']
    }
];
