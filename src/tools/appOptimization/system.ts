// Launchers, utilities, cleaners and note-taking apps.
import { group } from './games';
import type { App } from './apps';

export const MORE_LAUNCHERS: App[] = [
    {
        id: 'heroic',
        category: 'launchers',
        name: 'Heroic Games Launcher',
        tier: 'A-',
        price: 'Free, open source',
        url: 'https://heroicgameslauncher.com/',
        verdict: 'A light open-source client for Epic, GOG and Amazon libraries. The best way to run them on Linux.',
        usedBy: 'Linux and Steam Deck players with Epic or GOG libraries.',
        good: [
            'Runs Windows games with Wine or Proton on Linux',
            'Light, with no background load',
            'One window for several stores'
        ],
        bad: [
            'Unofficial, so features can break',
            'Some Epic features are missing',
            'Anti-cheat games may not run on Linux'
        ],
        settings: hw => [
            ['Default Wine or Proton version', hw.os === 'linux' ? 'Latest GE-Proton' : 'Not needed'],
            ['Check for updates on startup', 'On'],
            ['Close to tray', 'Off to really quit'],
            ['Cloud saves', 'On where supported']
        ],
        tips: ['Use Proton-GE from Heroic’s Wine manager for the best compatibility.']
    },
    {
        id: 'playnite',
        category: 'launchers',
        name: 'Playnite',
        tier: 'A-',
        price: 'Free, open source',
        url: 'https://playnite.link/',
        verdict: 'One library for Steam, Epic, GOG and others, with a fast interface. Windows only.',
        usedBy: 'Players with games spread across several stores.',
        good: ['Combines every library in one place', 'Fast and customisable', 'Fullscreen mode for a TV'],
        bad: ['Windows only', 'It launches the real launcher underneath', 'Some metadata needs fixing by hand'],
        os: ['windows'],
        settings: () => [
            ['Start with Windows', 'Off'],
            ['Library integrations', 'Only the stores you use'],
            ['Metadata downloads', 'Once, then off'],
            ['Fullscreen mode', 'Set up for a TV or handheld']
        ],
        tips: ['It does not replace the other launchers: keep them installed.']
    },
    {
        id: 'gog',
        category: 'launchers',
        name: 'GOG Galaxy',
        tier: 'B+',
        price: 'Free',
        url: 'https://www.gog.com/galaxy',
        verdict: 'Optional: GOG games are DRM-free and run without it. Galaxy adds achievements and library merging.',
        usedBy: 'People who want DRM-free games and one combined library.',
        good: ['GOG games work without it', 'Combines libraries', 'Fast updates'],
        bad: ['Heavier than the games need', 'Windows and Mac only', 'Integrations can be flaky'],
        os: ['windows', 'macos'],
        settings: () => [
            ['Start with Windows', 'Off'],
            ['Use offline installers for games you want to keep', 'Download them'],
            ['Overlay', 'Off unless you want it']
        ],
        tips: ['Download the offline installers and keep them: they work forever.']
    },
    {
        id: 'lutris',
        category: 'launchers',
        name: 'Lutris',
        tier: 'A-',
        price: 'Free, open source',
        url: 'https://lutris.net/',
        verdict:
            'The Linux game manager for everything outside Steam. Community install scripts handle Wine settings for you.',
        usedBy: 'Linux gamers running Battle.net, Epic and older Windows games.',
        good: ['Install scripts set Wine up for each game', 'Runs many launchers', 'Open source'],
        bad: ['Linux only', 'Scripts vary in quality', 'More fiddly than Steam'],
        os: ['linux'],
        settings: () => [
            ['Runner', 'Latest Wine-GE or Proton-GE'],
            ['DXVK and VKD3D', 'On'],
            ['Feral GameMode', 'On'],
            ['Install scripts', 'Use the highest-rated one']
        ],
        tips: ['Check the game’s page on Lutris for the recommended script before installing.']
    }
];

export const MORE_UTILITIES: App[] = [
    {
        id: 'hwinfo',
        category: 'utilities',
        name: 'HWiNFO',
        tier: 'S',
        price: 'Free for personal use',
        url: 'https://www.hwinfo.com/',
        verdict:
            'The most detailed sensor and hardware information tool, and what enthusiasts open first to find a hot or throttling part.',
        usedBy: 'Overclockers, reviewers and anyone diagnosing a hot or unstable PC.',
        good: ['More sensors than any other tool', 'Logs to a file', 'Free for personal use'],
        bad: ['Windows only', 'Overwhelming at first', 'Keeping it open adds a little background polling'],
        os: ['windows'],
        settings: () => [
            ['Sensors-only mode', 'On at start'],
            ['Polling interval', '2 seconds'],
            ['Logging', 'On while you test'],
            ['Run at startup', 'Off unless you monitor all day']
        ],
        tips: [
            'Watch CPU and GPU temperatures while gaming: sustained throttling points at cooling.',
            'Don’t stack several monitoring tools at once.'
        ]
    },
    {
        id: 'crystaldiskinfo',
        category: 'utilities',
        name: 'CrystalDiskInfo',
        tier: 'A-',
        price: 'Free',
        url: 'https://crystalmark.info/en/software/crystaldiskinfo/',
        verdict: 'Shows a drive’s health from its SMART data, so you see a failing disk before it fails.',
        usedBy: 'Anyone who wants to know if their SSD or hard drive is wearing out.',
        good: ['Simple', 'Health and temperature at a glance', 'Warns before a failure'],
        bad: ['Windows only', 'Cannot predict every failure', 'Installer may offer extras: choose carefully'],
        os: ['windows'],
        settings: () => [
            ['Resident in the tray', 'Off unless you want alerts'],
            ['Alert mail', 'Optional'],
            ['Before you rely on it', 'Back up anything on a drive it marks Caution']
        ],
        tips: ['A drive marked Caution is not “fine for now”: back it up.']
    },
    {
        id: 'ahk',
        category: 'utilities',
        name: 'AutoHotkey',
        tier: 'A',
        price: 'Free, open source',
        url: 'https://www.autohotkey.com/',
        verdict:
            'Scripts that remap keys, expand text and automate windows. Powerful, and scripts you download can do anything.',
        usedBy: 'Power users who automate repeated tasks.',
        good: ['Remap any key', 'Text expansion and window control', 'Tiny'],
        bad: ['Windows only', 'You write scripts', 'Downloaded scripts run with your permissions'],
        os: ['windows'],
        settings: () => [
            ['Version', 'v2'],
            ['Scripts from the internet', 'Read before running'],
            ['Run at startup', 'The scripts you rely on'],
            ['Compile to .exe', 'Only for scripts you trust']
        ],
        tips: ['Start with one key remap, then grow.', 'Anti-cheat may block AutoHotkey in games.']
    },
    {
        id: 'flow-launcher',
        category: 'utilities',
        name: 'Flow Launcher',
        tier: 'A-',
        price: 'Free, open source',
        url: 'https://www.flowlauncher.com/',
        verdict:
            'A fast keyboard launcher for Windows with plug-ins. A lighter and open alternative to the PowerToys launcher.',
        usedBy: 'Windows users who want an Alfred or Spotlight style launcher.',
        good: ['Plug-ins and web searches', 'Fast', 'Open source'],
        bad: ['Windows only', 'Plug-ins vary in quality', 'Overlaps with PowerToys Run and Everything'],
        os: ['windows'],
        settings: () => [
            ['Hotkey', 'Alt+Space'],
            ['Start on login', 'On'],
            ['Plug-ins', 'Only the ones you use'],
            ['Search with Everything plug-in', 'On if you have Everything']
        ],
        tips: ['Pairing it with Everything makes file search instant.']
    },
    {
        id: 'rufus',
        category: 'utilities',
        name: 'Rufus',
        tier: 'A',
        price: 'Free, open source',
        url: 'https://rufus.ie/',
        verdict: 'Makes a bootable USB stick from an ISO, and can skip Windows 11’s account and hardware checks.',
        usedBy: 'Anyone reinstalling Windows or trying Linux.',
        good: ['Fast and reliable', 'Windows install options', 'Tiny and portable'],
        bad: ['Windows only', 'Erases the target drive'],
        os: ['windows'],
        settings: () => [
            ['Partition scheme', 'GPT for UEFI, MBR for old BIOS'],
            ['Target drive', 'Check twice', 'Everything on it is erased.'],
            ['Download ISOs from', 'The official site only']
        ],
        tips: ['Rufus can disable the Windows 11 online-account step while writing the stick.']
    },
    {
        id: 'ventoy',
        category: 'utilities',
        name: 'Ventoy',
        tier: 'B+',
        price: 'Free, open source',
        url: 'https://www.ventoy.net/',
        verdict: 'Put many ISOs on one USB stick and choose at boot. Handy for repair and testing.',
        usedBy: 'Technicians and Linux hobbyists.',
        good: ['Boots many ISOs from one stick', 'Add ISOs by copying them', 'Windows and Linux'],
        bad: [
            'Some systems need Secure Boot tweaks',
            'Not every ISO works',
            'Controversy over binary files in the project'
        ],
        settings: () => [
            ['Secure Boot support', 'Enroll the key if your PC needs it'],
            ['Partition style', 'GPT on new PCs']
        ],
        tips: ['Test the stick on the PC you’ll use it on.']
    },
    {
        id: 'winrar',
        category: 'utilities',
        name: 'WinRAR',
        tier: 'B',
        price: 'Paid, with a nag screen',
        url: 'https://www.win-rar.com/',
        verdict: 'Works fine and keeps working after the trial, but 7-Zip does nearly everything for free.',
        usedBy: 'People used to RAR files.',
        good: ['Creates RAR archives', 'Recovery records', 'Familiar'],
        bad: [
            'Nag screen after the trial',
            'Had a serious security flaw in 2023: keep it updated',
            '7-Zip is free and similar'
        ],
        os: ['windows'],
        settings: () => [
            ['Version', 'Newest', 'Older versions had security holes.'],
            ['Add recovery record', 'For archives you keep']
        ],
        tips: ['If you only extract RAR files, 7-Zip opens them.']
    }
];

export const CLEANERS: App[] = [
    {
        id: 'storage-sense',
        category: 'cleaners',
        name: 'Windows Storage Sense',
        tier: 'S',
        price: 'Free, built into Windows',
        url: 'https://support.microsoft.com/windows/storage-sense',
        verdict: 'For most people it is all a cleaner needs to be: safe, built in and automatic.',
        usedBy: 'Most careful users, because it cannot delete something it should not.',
        good: ['Built in and safe', 'Runs on its own', 'No ads or telemetry beyond Windows'],
        bad: ['Does not find duplicates or large files', 'Not for browser privacy cleaning'],
        os: ['windows'],
        settings: () => [
            ['Storage Sense', 'On', 'Settings ➔ System ➔ Storage.'],
            ['Run Storage Sense', 'Every week or when low on space'],
            ['Delete temporary files', 'On'],
            [
                'Recycle Bin and Downloads',
                'Recycle Bin only, Downloads never',
                'It can delete your downloads: leave that off.'
            ]
        ],
        tips: ['“Temporary files” in Storage shows exactly what it will remove: read it first.']
    },
    {
        id: 'bleachbit',
        category: 'cleaners',
        name: 'BleachBit',
        tier: 'A',
        price: 'Free, open source',
        url: 'https://www.bleachbit.org/',
        verdict:
            'The open-source cleaner: no telemetry, no registry cleaner, no ads. Dangerous only if you tick the wrong boxes.',
        usedBy: 'Linux and privacy-minded users, and administrators who prefer a tool they can audit.',
        good: ['Open source and free of ads and telemetry', 'No registry cleaner', 'Cleans browsers and system junk'],
        bad: [
            'A long list of boxes: ticking the wrong ones deletes passwords and sessions',
            'Overwriting files is slow and wears SSDs',
            'Looks plain'
        ],
        warnings: hw =>
            hw.os === 'windows'
                ? [['Close your browsers before cleaning, and always click Preview first.', 'warn']]
                : [],
        settings: () => [
            ...group('Safe to tick', [
                ['System: temporary files and cache', 'Yes'],
                ['Thumbnail cache', 'Yes'],
                ['Browser: cache only', 'Yes']
            ]),
            ...group('Think first', [
                [
                    'Browser: cookies, passwords, form data, sessions',
                    'Leave unticked unless you want to be signed out',
                    'Passwords and sessions go with them.'
                ],
                ['Overwrite files to prevent recovery', 'Off on an SSD', 'It wears the drive and does little on SSDs.'],
                ['Preview', 'Always first']
            ])
        ],
        tips: [
            'Run it as a normal user first: root mode touches system files.',
            'It frees space, but it will not make a healthy PC faster.'
        ]
    },
    {
        id: 'czkawka',
        category: 'cleaners',
        name: 'Czkawka',
        tier: 'A-',
        price: 'Free, open source',
        url: 'https://github.com/qarmin/czkawka',
        verdict:
            'Finds duplicates, empty folders, similar pictures and big files. It frees real space and never touches the registry.',
        usedBy: 'People cleaning up large photo, video and download folders.',
        good: ['Duplicate and similar-image search', 'Very fast (Rust)', 'No telemetry'],
        bad: ['It finds files: you decide what to delete', 'Deleting the wrong duplicate loses data'],
        settings: () => [
            ['Delete mode', 'Move to the Recycle Bin or trash', 'Never permanent delete the first time.'],
            ['Search method for duplicates', 'Hash (exact) first'],
            ['Folders to exclude', 'System and program folders'],
            ['Keep one copy', 'Check which one it keeps']
        ],
        tips: [
            'Start with empty folders and exact duplicates: they are safe.',
            'Back up before deleting similar images: “similar” is not “identical”.'
        ]
    },
    {
        id: 'wiztree',
        category: 'cleaners',
        name: 'WizTree',
        tier: 'A',
        price: 'Free for personal use',
        url: 'https://diskanalyzer.com/',
        verdict:
            'Shows what is eating your disk in seconds, by reading the file table directly. It deletes nothing by itself.',
        usedBy: 'Anyone who needs to know why a drive is full.',
        good: ['Scans a whole drive in seconds', 'Clear map of large files', 'Doesn’t delete behind your back'],
        bad: ['Windows only', 'Free for personal use only'],
        os: ['windows'],
        settings: () => [
            ['Run as administrator', 'On', 'It needs it to read the file table.'],
            ['Scan the system drive', 'First'],
            ['Sort by size', 'Yes']
        ],
        tips: ['Look at the biggest folders first: it is often a game library, a hibernation file or old installers.']
    },
    {
        id: 'bcuninstaller',
        category: 'cleaners',
        name: 'Bulk Crap Uninstaller',
        tier: 'A',
        price: 'Free, open source',
        url: 'https://www.bcuninstaller.com/',
        verdict: 'The best uninstaller: removes many programs at once and finds leftovers.',
        usedBy: 'Technicians cleaning old PCs.',
        good: ['Bulk removal', 'Finds leftover files and registry keys', 'Free and open source'],
        bad: [
            'Windows only',
            'Leftover detection is guesswork: review each item',
            'Powerful enough to remove the wrong thing'
        ],
        os: ['windows'],
        warnings: () => [['Create a restore point first, and review the leftover list before you confirm.', 'warn']],
        settings: () => [
            ['Create a restore point', 'On'],
            ['Leftover cleanup', 'Safe or Very good matches only'],
            ['Quiet uninstall', 'On for programs you know']
        ],
        tips: ['Don’t remove drivers and runtimes you don’t recognise.']
    },
    {
        id: 'autoruns',
        category: 'cleaners',
        name: 'Autoruns',
        tier: 'S',
        price: 'Free (Microsoft Sysinternals)',
        url: 'https://learn.microsoft.com/sysinternals/downloads/autoruns',
        verdict:
            'Not a cleaner, and the tool that actually makes boot faster: shows everything that starts with Windows.',
        usedBy: 'Administrators and security people hunting startup items.',
        good: ['Shows everything that starts with Windows', 'Hides Microsoft entries', 'Untick, don’t delete'],
        bad: ['Windows only', 'Disabling the wrong driver can stop Windows booting'],
        os: ['windows'],
        warnings: () => [['Only untick items you recognise. Do not touch drivers or Microsoft entries.', 'warn']],
        settings: () => [
            ['Options ➔ Hide Microsoft entries', 'On'],
            ['Options ➔ Hide Windows entries', 'On'],
            ['Logon and Scheduled Tasks tabs', 'Check first'],
            ['Untick to disable', 'Not delete']
        ],
        tips: ['Check VirusTotal from the Options menu for anything you don’t recognise.']
    },
    {
        id: 'privazer',
        category: 'cleaners',
        name: 'PrivaZer',
        tier: 'B',
        price: 'Free, donation supported',
        url: 'https://privazer.com/',
        verdict: 'Thorough traces cleaning, closed source. For privacy more than space.',
        usedBy: 'People who want deep trace removal.',
        good: ['Very thorough', 'Secure overwrite options', 'Free'],
        bad: ['Closed source', 'Aggressive overwriting on an SSD wears it', 'Hard to know what it removes'],
        os: ['windows'],
        settings: () => [
            ['Overwrite', 'Off on SSDs'],
            ['Scan then review', 'Before cleaning'],
            ['Run at startup', 'Off']
        ],
        tips: ['If you want something you can audit, BleachBit is the open choice.']
    },
    {
        id: 'ccleaner',
        category: 'cleaners',
        name: 'CCleaner',
        tier: 'B-',
        price: 'Free, with paid upsell',
        url: 'https://www.ccleaner.com/',
        verdict:
            'Was the default for years. Now owned by Gen Digital, with telemetry, upsells and a past supply-chain incident.',
        usedBy: 'People who have used it for years.',
        good: ['Easy to use', 'Startup and uninstall tools', 'Familiar'],
        bad: [
            'Owned by Gen Digital (Avast, Norton), with telemetry that can be turned off',
            'Background services and upgrade prompts',
            'A 2017 update was compromised with malware',
            'The registry cleaner has no real speed benefit'
        ],
        os: ['windows', 'macos'],
        settings: () => [
            ['Usage data sharing', 'Off', 'Options ➔ Privacy.'],
            ['Registry cleaner', 'Skip', 'It brings little gain and some risk.'],
            ['Monitoring and background services', 'Off'],
            ['Installer extras', 'Decline']
        ],
        tips: ['Storage Sense and BleachBit do the same job without the extras.']
    },
    {
        id: 'revo',
        category: 'cleaners',
        name: 'Revo Uninstaller',
        tier: 'B+',
        price: 'Free, or paid Pro',
        url: 'https://www.revouninstaller.com/',
        verdict: 'A popular uninstaller with leftover scanning. Bulk Crap Uninstaller does more for free.',
        usedBy: 'People who want a simple uninstaller with leftover scanning.',
        good: ['Simple interface', 'Leftover scan', 'Monitors installs in Pro'],
        bad: ['Best features are paid', 'Closed source', 'Windows only'],
        os: ['windows'],
        settings: () => [
            ['Create a restore point', 'On'],
            ['Leftover scan', 'Moderate'],
            ['Delete only items it marks bold', 'Yes']
        ],
        tips: ['Don’t use Advanced mode on core system software.']
    }
];

export const NOTES: App[] = [
    {
        id: 'obsidian',
        category: 'notes',
        name: 'Obsidian',
        tier: 'S',
        price: 'Free, paid sync and publish',
        url: 'https://obsidian.md/',
        verdict:
            'Plain Markdown files in a folder you own, with links, graph and over a thousand plug-ins. The one many power users pick.',
        usedBy: 'Developers, researchers and writers who want notes that last decades.',
        good: [
            'Notes are plain files that you control',
            'Backlinks, graph and the biggest plug-in library',
            'Works fully offline'
        ],
        bad: [
            'The app itself is not open source',
            'Plug-ins can read your whole vault',
            'Sync is paid, or you set up your own'
        ],
        settings: () => [
            ...group('Files', [
                ['Vault location', 'A normal folder you back up', 'Not inside two sync tools at once.'],
                ['Default location for new notes', 'A single inbox folder'],
                ['Automatically update internal links', 'On']
            ]),
            ...group('Plug-ins', [
                [
                    'Restricted mode',
                    'Off only when you use plug-ins',
                    'Plug-ins run code with access to your vault: install few, from known authors.'
                ],
                ['Daily notes, Templates', 'On (built in)'],
                ['Plug-ins worth knowing', 'Dataview, Templater, Tasks, Obsidian Git']
            ]),
            ...group('Sync and backup', [
                ['Sync', 'Obsidian Sync, Syncthing, git or iCloud', 'Pick one.'],
                ['Backup', 'Git or a periodic copy']
            ])
        ],
        tips: [
            'Use the “Debug startup time” command to see which plug-ins slow it down.',
            'Don’t run two sync tools on one vault: that creates conflicts.',
            'Since it’s just Markdown files, you can leave any time.'
        ]
    },
    {
        id: 'logseq',
        category: 'notes',
        name: 'Logseq',
        tier: 'A-',
        price: 'Free, open source',
        url: 'https://logseq.com/',
        verdict:
            'An open-source outliner where every line is a block. Good for daily journals, with two diverging versions to choose between.',
        usedBy: 'People who think in outlines and want open source.',
        good: ['Open source (AGPL)', 'Journal-first workflow', 'Block references'],
        bad: [
            'Two diverging branches (file-based and database) cause confusion',
            'Slower on large graphs',
            'Smaller plug-in set'
        ],
        settings: () => [
            [
                'Version',
                'The file-based one for plain Markdown files',
                'The newer database version stores data differently.'
            ],
            ['Auto-save and backups', 'On'],
            ['Plug-ins', 'Few'],
            ['Folder', 'One you back up']
        ],
        tips: ['Check which version your plug-ins support before updating.']
    },
    {
        id: 'joplin',
        category: 'notes',
        name: 'Joplin',
        tier: 'A',
        price: 'Free, open source',
        url: 'https://joplinapp.org/',
        verdict: 'Open-source Markdown notes with end-to-end encrypted sync to the storage you already have.',
        usedBy: 'People who want encrypted, open notes without a subscription.',
        good: ['Encrypted sync with Dropbox, OneDrive, Nextcloud, WebDAV or S3', 'Open source', 'Web clipper'],
        bad: ['No backlinks or graph by default', 'Interface is plain', 'Small plug-in set'],
        settings: () => [
            ['Synchronisation target', 'Your own storage'],
            ['End-to-end encryption', 'On', 'Settings ➔ Encryption.'],
            ['Master key', 'Backed up offline'],
            ['Editor', 'Markdown']
        ],
        tips: ['Save the encryption key somewhere safe: losing it loses the notes.']
    },
    {
        id: 'notion',
        category: 'notes',
        name: 'Notion',
        tier: 'A-',
        price: 'Free, with paid plans',
        url: 'https://www.notion.com/',
        verdict: 'The best for teams and databases, not for private offline notes. Your data lives on their servers.',
        usedBy: 'Teams, startups and people who build wikis and trackers.',
        good: ['Databases and views', 'Real-time collaboration', 'Very polished'],
        bad: ['Cloud only: weak offline use', 'Your data sits on their servers', 'Export to Markdown is imperfect'],
        settings: () => [
            ['Offline pages', 'Mark important pages for offline'],
            ['Export a backup', 'Regularly', 'Settings ➔ Export all workspace content.'],
            ['Page sharing', 'Check what is public']
        ],
        tips: ['Export a backup so you can leave if you need to.']
    },
    {
        id: 'onenote',
        category: 'notes',
        name: 'OneNote',
        tier: 'B+',
        price: 'Free with a Microsoft account',
        url: 'https://www.onenote.com/',
        verdict: 'Free-form pages with ink and sync across Microsoft devices. Fine for handwritten and mixed notes.',
        usedBy: 'Students and people who write by pen.',
        good: ['Free-form canvas and ink', 'Syncs with Microsoft 365', 'Free'],
        bad: ['Closed format, hard to export', 'Weak on Linux', 'The Windows app is being changed'],
        os: ['windows', 'macos'],
        settings: () => [
            ['Offline sync', 'On'],
            ['Backup', 'Regular copy'],
            ['Default notebook', 'A single one']
        ],
        tips: ['Export important notebooks as PDF as a backup.']
    },
    {
        id: 'apple-notes',
        category: 'notes',
        name: 'Apple Notes',
        tier: 'B+',
        price: 'Free with an Apple device',
        url: 'https://support.apple.com/guide/notes',
        verdict: 'Surprisingly capable and effortless on Apple devices. Useless elsewhere.',
        usedBy: 'People only in the Apple ecosystem.',
        good: ['Fast, built in', 'Handwriting, scanning and sharing', 'Syncs through iCloud'],
        bad: ['Apple devices only', 'Locked notes use a separate password', 'Hard to leave'],
        os: ['macos'],
        settings: () => [
            ['iCloud sync', 'On'],
            ['Lock sensitive notes', 'Yes'],
            ['Sort and default account', 'iCloud, not On My Mac']
        ],
        tips: ['Keep a periodic export if you may switch devices.']
    },
    {
        id: 'notesnook',
        category: 'notes',
        name: 'Notesnook',
        tier: 'A-',
        price: 'Free, with paid plans',
        url: 'https://notesnook.com/',
        verdict: 'Open-source, end-to-end encrypted notes with sync on every platform.',
        usedBy: 'People who want encrypted notes with a simple app.',
        good: ['Zero-knowledge encryption', 'Open source', 'Apps on every platform'],
        bad: ['Pro features are paid', 'Smaller community'],
        settings: () => [
            ['Encryption', 'On by default'],
            ['App lock', 'On'],
            ['Backup', 'Automatic, to a folder you keep']
        ],
        tips: ['Check restore from a backup works before you rely on it.']
    },
    {
        id: 'anytype',
        category: 'notes',
        name: 'Anytype',
        tier: 'B+',
        price: 'Free, with paid options',
        url: 'https://anytype.io/',
        verdict:
            'Local-first and encrypted, with objects and relations instead of plain pages. Interesting, but a different model.',
        usedBy: 'People who want Notion’s structure with local ownership.',
        good: ['Local-first with end-to-end encryption', 'Free sync over a local network', 'Objects and types'],
        bad: ['License is source-available, not fully open source', 'Not plain Markdown files', 'Learning curve'],
        settings: () => [
            ['Recovery phrase', 'Saved offline', 'It is the key to your data.'],
            ['Sync', 'Local network, or the free remote backup'],
            ['Export', 'Back up as Markdown now and then']
        ],
        tips: ['Write the recovery phrase on paper before you store anything important.']
    },
    {
        id: 'trilium',
        category: 'notes',
        name: 'Trilium (TriliumNext)',
        tier: 'B+',
        price: 'Free, open source',
        url: 'https://github.com/TriliumNext/Trilium',
        verdict: 'A powerful self-hosted note tree with scripting. Best for people who want their own server.',
        usedBy: 'Self-hosters and people who build large note trees.',
        good: ['Very deep note hierarchy', 'Scripting and relations', 'Self-hostable'],
        bad: ['Self-hosting is on you', 'Heavier than plain files', 'Unusual interface'],
        settings: () => [
            ['Protected notes', 'On for private ones'],
            ['Backup', 'Daily, kept off the server'],
            ['HTTPS', 'Required if hosted']
        ],
        tips: ['Use the maintained TriliumNext fork rather than the original.']
    },
    {
        id: 'evernote',
        category: 'notes',
        name: 'Evernote',
        tier: 'C',
        price: 'Free (limited), or paid',
        url: 'https://evernote.com/',
        verdict:
            'Once the default. Since 2022 under new owners, with a tight free plan and price rises. Better options exist.',
        usedBy: 'Long-time users who haven’t moved yet.',
        good: ['Web clipper and search', 'Many years of notes in one place'],
        bad: ['Free plan is very limited', 'Paid prices rose', 'Closed format'],
        settings: () => [
            ['Export your notes', 'Now', 'File ➔ Export notes, as ENEX.'],
            ['Move to', 'Obsidian, Joplin or Notion']
        ],
        tips: ['Joplin and Obsidian can import Evernote exports.']
    }
];
