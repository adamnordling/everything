// Games: in-game and Windows settings that change how they run, with limits per system.
// Menu names are from memory and patches rename them, so each page says where to look.
import type { App, Hardware, Setting, Warning } from './apps';

/** Puts a heading over a run of settings. */
export const group = (title: string, rows: Setting[]): Setting[] =>
    rows.map(([name, value, why = '']) => [name, value, why, title]);

const when = (condition: boolean, rows: Setting[]): Setting[] => (condition ? rows : []);

/** Warnings that apply only when the condition holds; typed here so each literal is read as a warning. */
export const warnIf = (condition: boolean, ...warnings: Warning[]): Warning[] => (condition ? warnings : []);

const SYSTEM_GRAPHICS: [string, string, string] = [
    'Graphics preference for the game',
    'High performance',
    'Windows Settings ➔ System ➔ Display ➔ Graphics. Laptops often run games on the weak chip until you set this.'
];

/** Riot games share one anti-cheat, so League and TFT share these notes. */
const riotWarnings = (hw: Hardware): Warning[] => [
    ...warnIf(hw.os === 'macos', [
        'The Vanguard notes below are for Windows. Check Riot’s support page that a Mac client is still offered before installing.',
        'warn'
    ]),
    ...warnIf(hw.os === 'windows', [
        'Windows 11 needs TPM 2.0 and Secure Boot switched on in the BIOS for Vanguard, or the game won’t start. That is a firmware setting: check your motherboard’s manual before changing it.',
        'warn'
    ]),
    ...warnIf(hw.ram > 0 && hw.ram <= 8, [
        'With 8 GB or less, turn on “Close client during game” and quit browsers before you queue.',
        'warn'
    ]),
    ...warnIf(hw.gpu === 'intel', [
        'On integrated graphics, shadows off, low effects and a 60 FPS cap still play fine.',
        'warn'
    ])
];

const leagueVideo = (hw: Hardware): Setting[] =>
    group('Video (in game: Esc ➔ Video)', [
        ['Resolution', 'Your monitor’s native', 'Lower only if the frame rate is the problem.'],
        ['Window mode', 'Fullscreen', 'Lowest delay; Borderless if you alt-tab a lot.'],
        ['Frame rate cap', 'Monitor refresh rate, or a little above', 'Uncapped just heats the graphics card.'],
        ['Vertical sync', 'Off', 'Adds input delay; turn on only if tearing bothers you.'],
        ['Character quality', hw.gpu === 'intel' ? 'Very low' : 'Medium'],
        ['Environment quality', 'Low'],
        ['Effects quality', 'Low or Medium'],
        ['Shadows', 'Off', 'The biggest single cost to the graphics card.'],
        ['Anti-aliasing', 'Off'],
        [
            'Hide Eye Candy',
            hw.gpu === 'intel' || (hw.ram > 0 && hw.ram <= 8) ? 'On' : 'Off',
            'Strips decorative effects.'
        ]
    ]);

export const GAMES: App[] = [
    {
        id: 'tft',
        category: 'games',
        name: 'Teamfight Tactics',
        tier: 'S+',
        price: 'Free',
        url: 'https://teamfighttactics.leagueoflegends.com/',
        verdict: 'The lightest game here: almost anything runs it, so it is mostly about the client and the hotkeys.',
        good: ['Runs on very modest hardware', 'Frame rate barely affects how you play'],
        bad: ['Shares League’s Vanguard anti-cheat', 'The client uses more memory than the match does'],
        facts: [
            ['Limited by', 'Almost nothing'],
            ['Anti-cheat', 'Riot Vanguard'],
            ['Linux', 'No'],
            ['Shares', 'The League client']
        ],
        glance: 'Light · Linux: no',
        os: ['windows', 'macos'],
        warnings: riotWarnings,
        settings: hw => [
            ...group('Client', [
                ['Low Spec Mode', 'On for a weak PC', 'Speeds up menus and lobbies, not the match.'],
                ['Close client during game', 'On if memory is tight', 'You reopen the client for the next queue.']
            ]),
            ...group('Video (in game: Esc ➔ Video)', [
                ['Frame rate cap', '60', 'More changes nothing you can use in a turn-based game.'],
                ['Vertical sync', 'On', 'No aiming here, so a clean picture costs nothing.'],
                ['Shadows', 'Off'],
                ['Effects quality', 'Low', 'Spells fill the board less.'],
                ['Character quality', 'Low'],
                ['Hide Eye Candy', hw.gpu === 'intel' ? 'On' : 'Off']
            ]),
            ...group('Hotkeys (defaults)', [
                ['Reroll shop', 'D', 'Faster than clicking.'],
                ['Buy experience', 'F'],
                ['Sell unit', 'E', 'Hover the unit, press E.']
            ]),
            ...when(hw.os === 'windows', [
                ...group('Windows', [
                    SYSTEM_GRAPHICS,
                    [
                        'Overlays (Discord, GeForce, Steam)',
                        'Off while playing',
                        'Vanguard and overlays disagree, and overlays cost frames.'
                    ]
                ])
            ])
        ],
        tips: [
            'Click another player’s portrait to scout their board without leaving yours.',
            'Press Ctrl+F in a match to see your FPS and ping.',
            'Ping spikes are almost always network: a cable beats Wi-Fi.',
            'Client repair (Settings ➔ General ➔ Initiate Repair) fixes most failed patches.',
            'Restart after Windows updates before queueing: Vanguard sometimes needs it.'
        ]
    },
    {
        id: 'league',
        category: 'games',
        name: 'League of Legends',
        tier: 'S',
        price: 'Free',
        url: 'https://www.leagueoflegends.com/',
        verdict: 'Forgiving on weak hardware: shadows off and a frame cap give most of the gain.',
        good: ['Runs well on old and modest PCs', 'Few settings matter, and they are easy'],
        bad: [
            'Vanguard needs Windows 11 firmware settings and blocks Linux',
            'The client takes memory unless set to close'
        ],
        facts: [
            ['Limited by', 'CPU and network'],
            ['Anti-cheat', 'Riot Vanguard'],
            ['Linux', 'No'],
            ['Ranked by', 'Frame rate and ping']
        ],
        glance: 'Light · Linux: no',
        os: ['windows', 'macos'],
        warnings: riotWarnings,
        settings: hw => [
            ...group('Client', [
                ['Low Spec Mode', 'On for a weak PC', 'Speeds up menus and champion select, not the match.'],
                ['Close client during game', 'On if memory is tight', 'You reopen the client after the match.']
            ]),
            ...leagueVideo(hw),
            ...when(hw.os === 'windows', [
                ...group('Windows', [
                    SYSTEM_GRAPHICS,
                    ['Game Mode', 'On'],
                    [
                        'Overlays (Discord, GeForce, Steam)',
                        'Off while playing',
                        'Overlays cost frames and can clash with Vanguard.'
                    ]
                ])
            ])
        ],
        tips: [
            'Press Ctrl+F in a match to see FPS and ping.',
            'Lag spikes are mostly network: use a cable, and close uploads and cloud backups before queueing.',
            'Initiate Repair in the client’s General settings fixes most patch problems.',
            'Dual booting? Linux installs often turn Secure Boot off: switch it back on for the Windows side.',
            'Sources conflict on the frame cap: your refresh rate is enough, a few above is also fine.'
        ]
    },
    {
        id: 'poe',
        category: 'games',
        name: 'Path of Exile',
        tier: 'A',
        price: 'Free',
        url: 'https://pathofexile.com/',
        verdict:
            'Plays on modest hardware until the screen fills: what you draw, not the graphics card, sets your frame rate.',
        good: ['Several renderers to fall back on', 'A loot filter cuts clutter and effects'],
        bad: ['Late maps with big effects hit CPU and memory', 'Memory use grows over a long session'],
        facts: [
            ['Limited by', 'CPU and memory in busy maps'],
            ['Renderers', 'DirectX 11, DirectX 12, Vulkan'],
            ['Linux', 'Through Steam (Proton)'],
            ['Anti-cheat', 'No kernel driver']
        ],
        glance: 'CPU-bound · Linux: Proton',
        minRam: 16,
        warnings: hw => [
            ...warnIf(hw.os === 'linux', [
                'There is no native Linux client: use the Steam version through Proton and check ProtonDB for your graphics card first.',
                'warn'
            ]),
            ...warnIf(hw.os === 'macos', [
                'Check Grinding Gear Games’ support page for the current Mac client before installing.',
                'warn'
            ]),
            ...warnIf(hw.ram > 0 && hw.ram <= 8, [
                'At 8 GB or less, late maps will swap to disk and stutter. Close the browser, and restart the game every few hours.',
                'warn'
            ])
        ],
        settings: hw => [
            ...group('Graphics (Options ➔ Graphics)', [
                [
                    'Renderer',
                    hw.gpu === 'amd' ? 'DirectX 11, then try Vulkan' : 'DirectX 11, then try Vulkan or DirectX 12',
                    'If busy areas hitch, switch renderer and restart. Each renderer keeps its own shader cache.'
                ],
                ['Frame rate limit', 'Your monitor’s refresh rate'],
                ['Vertical sync', 'Off'],
                [
                    'Texture quality',
                    hw.gpu === 'intel' ? 'Medium' : 'High',
                    'Needs graphics memory: lower it if the game stutters at the start of a map.'
                ],
                ['Shadows and lighting', 'Low', 'Cheap to lower and hard to notice when you are fighting.']
            ]),
            ...group('Crowded fights', [
                [
                    'Loot filter',
                    'A strict one (NeverSink or similar)',
                    'Hides junk drops, so the game draws and sorts far less.'
                ],
                [
                    'Effects of other players and minions',
                    'Reduced where the game offers it',
                    'Minion and totem builds cause the heaviest effect spam.'
                ]
            ]),
            ...when(hw.os === 'windows', [
                ...group('Windows', [
                    SYSTEM_GRAPHICS,
                    ['Install location', 'An SSD', 'Level loads and shader cache reads depend on it.']
                ])
            ])
        ],
        tips: [
            'Memory climbs the longer you map: a quick restart clears it.',
            'Stutter only on the first run of a skill or area is shader building. It goes away on later runs.',
            'Heavy skills are the biggest FPS drop of all: try a lighter effect on the same build before buying hardware.',
            'On Linux, install from Steam and let Proton build its shader cache before you judge performance.'
        ]
    },
    {
        id: 'wow',
        category: 'games',
        name: 'World of Warcraft',
        tier: 'A-',
        price: 'Subscription',
        url: 'https://worldofwarcraft.blizzard.com/',
        verdict:
            'Raids and capital cities are limited by the processor, so settings and add-ons matter more than the graphics card.',
        good: ['Scales from old PCs to very fast ones', 'Native Mac client'],
        bad: ['Add-ons are often the real cause of lag', 'The new cities can stutter on DirectX 12'],
        facts: [
            ['Limited by', 'CPU in raids and cities'],
            ['Graphics API', 'DirectX 12, DirectX 11 (legacy)'],
            ['Linux', 'Unofficial'],
            ['Mac', 'Native']
        ],
        glance: 'CPU-bound · Linux: unofficial',
        minRam: 16,
        warnings: hw => [
            ...warnIf(hw.os === 'linux', [
                'Blizzard doesn’t support Linux. People run it through Battle.net in Lutris, Bottles or Wine, but a game update can break it.',
                'warn'
            ]),
            ...warnIf(hw.os === 'macos', [
                'On a Mac the DirectX choices are replaced by Metal, so skip those rows.',
                'info'
            ]),
            ...warnIf(hw.ram > 0 && hw.ram <= 8, [
                'At 8 GB or less, WoW with add-ons and a browser open will page to disk. Limit add-ons first.',
                'warn'
            ])
        ],
        settings: hw => [
            ...group('Graphics (Esc ➔ System ➔ Graphics)', [
                [
                    'Graphics API',
                    'DirectX 12',
                    'If cities freeze for a second or two, switch to DirectX 11 (legacy). Some players on newer NVIDIA cards report DirectX 12 problems.'
                ],
                ['Vertical sync', 'Off'],
                ['Render scale', hw.gpu === 'intel' ? '75–90%' : '100%', 'About 90% is hard to tell apart at 1080p.'],
                ['Anti-aliasing', 'CMAA2 or off'],
                ['Shadow quality', 'Low'],
                ['Liquid detail', 'Fair'],
                ['SSAO', 'Off'],
                ['Depth effects', 'Off'],
                ['Ray-traced shadows', 'Off'],
                ['Ground clutter', 'Low'],
                ['View distance', 'Medium'],
                [
                    'Particle density',
                    'High for raids, Low or Medium for cities',
                    'Guides disagree: high keeps boss effects readable, low calms crowded places.'
                ],
                ['Projected textures', 'On', 'Shows ground effects you must avoid.']
            ]),
            ...group('Frame rate (Advanced)', [
                ['Max foreground FPS', 'Your monitor’s refresh rate', 'Cap here, not with vsync.'],
                ['Max background FPS', '30', 'Saves power when you tab away.']
            ]),
            ...when(hw.os === 'windows', [...group('Windows', [SYSTEM_GRAPHICS, ['Install location', 'An SSD']])])
        ],
        tips: [
            'Test add-ons: turn them all off, play, then re-enable the big ones (damage meters, auras) one at a time.',
            'Details! and WeakAuras are common causes of raid lag when configured heavily.',
            'Deleting the Cache folder is a safe fix after a patch. Back up WTF before deleting it: it holds your settings.',
            'Stutter that starts in a new area or after a patch is usually shader building, not your hardware.',
            'A strong single core, or lots of processor cache, helps more than a bigger graphics card.'
        ]
    },
    {
        id: 'bdo',
        category: 'games',
        name: 'Black Desert Online',
        tier: 'B+',
        price: 'Buy to play',
        url: 'https://www.naeu.playblackdesert.com/',
        verdict: 'Very demanding in towns and node wars; the DirectX 12 switch and a handful of options do the most.',
        good: ['Large gains from a few settings', 'Works through Proton on Steam (reports)'],
        bad: ['Heavy on memory and disk', 'Crowds crush frame rate on any PC'],
        facts: [
            ['Limited by', 'Memory, disk and CPU in crowds'],
            ['Graphics API', 'DirectX 11, DirectX 12'],
            ['Linux', 'Through Proton (reports)'],
            ['Mac', 'No']
        ],
        glance: 'Heavy · Linux: Proton',
        os: ['windows', 'linux'],
        minRam: 16,
        warnings: hw => [
            ...warnIf(hw.os === 'linux', [
                'Works through Proton on Steam in community reports, not officially. Use the DirectX 12 option on the title screen, and check ProtonDB for your hardware.',
                'warn'
            ]),
            ...warnIf(hw.ram > 0 && hw.ram <= 8, [
                'At 8 GB or less BDO swaps heavily in towns. Install it on an SSD, close everything else and use the lowest settings.',
                'warn'
            ]),
            ...warnIf(hw.gpu === 'intel', [
                'Integrated graphics will struggle: use the lowest preset, a lower resolution and upscaling.',
                'warn'
            ])
        ],
        settings: hw => [
            ...group('Graphics (Options ➔ Graphics)', [
                [
                    'Graphics API',
                    'DirectX 12',
                    'Set on the title screen. Reports on Linux and Windows show a large gain.'
                ],
                ['Graphics quality', 'Optimization mode, or Very low and Low for PvP and crowds'],
                ['Resolution', 'Native, or lower for a big gain', 'The most effective single change.'],
                [
                    'Upscaling (FidelityFX CAS)',
                    hw.gpu === 'intel' || (hw.ram > 0 && hw.ram <= 8) ? 'On, rendering below native' : 'Optional'
                ],
                ['Auto frame-rate optimization', 'Off', 'It scales the picture on its own and adds input-delay jumps.'],
                ['Far sight', 'Off'],
                ['Camera shake and blur', 'Off'],
                ['Frame rate limit', 'Your monitor’s refresh rate'],
                ['Vertical sync', 'Off']
            ]),
            ...when(
                hw.os === 'linux',
                group('Linux', [
                    ['Cinema mode', 'On', 'Linux guides report a frame-rate gain.'],
                    ['Proton launch options', 'MANGOHUD=1 %command%', 'Shows frame rate and load.']
                ])
            ),
            ...when(hw.os === 'windows', [
                ...group('Windows', [
                    SYSTEM_GRAPHICS,
                    ['Install location', 'An SSD', 'BDO streams from disk: a hard drive makes towns stutter.'],
                    ['Fullscreen optimizations', 'Off for an older PC', 'Launcher file ➔ Properties ➔ Compatibility.']
                ])
            ])
        ],
        tips: [
            'Look for the options that hide other players’ effects and limit how many characters show: they matter most in towns and node wars.',
            'Lower the resolution before anything else: it cuts graphics load more than any single quality option.',
            'If you see flashing colours in missions, DirectX 12 fixed it for some Steam Deck players.',
            'Drivers matter: update before blaming the game.'
        ]
    },
    {
        id: 'poe2',
        category: 'games',
        name: 'Path of Exile 2',
        tier: 'B',
        price: 'Free early access, or buy',
        url: 'https://pathofexile2.com/',
        verdict: 'The newest engine here: heavy on the graphics card and memory, and picky about the renderer.',
        good: ['Upscaling can claw back frames', 'Choice of DirectX 12 or Vulkan'],
        bad: ['Stutter and crashes depend on card and renderer', 'Needs plenty of graphics memory'],
        facts: [
            ['Limited by', 'Graphics card and memory'],
            ['Renderers', 'DirectX 12, Vulkan'],
            ['Linux', 'Through Steam (Proton)'],
            ['Anti-cheat', 'No kernel driver']
        ],
        glance: 'Heavy · Linux: Proton',
        minRam: 16,
        warnings: hw => [
            ...warnIf(hw.os === 'macos', [
                'Check Grinding Gear Games’ support page for whether a Mac client is offered.',
                'warn'
            ]),
            ...warnIf(hw.os === 'linux', [
                'Use the Steam version through Proton: Vulkan is the natural renderer there. Check ProtonDB for your card.',
                'warn'
            ]),
            ...warnIf(hw.gpu === 'amd', [
                'Some AMD owners report crashes on Vulkan: if you get them, go back to DirectX 12.',
                'warn'
            ]),
            ...warnIf(hw.gpu === 'intel', [
                'On integrated graphics this will run poorly even at low settings. Use upscaling and a low resolution.',
                'warn'
            ]),
            ...warnIf(hw.ram > 0 && hw.ram <= 8, [
                '8 GB or less is below what this game is comfortable with: expect stutter in big areas.',
                'warn'
            ])
        ],
        settings: hw => [
            ...group('Graphics (Options ➔ Graphics)', [
                [
                    'Renderer',
                    'DirectX 12 first',
                    'If you get repeated hitching DirectX 12 doesn’t cause on others, try Vulkan and restart.'
                ],
                ['Dynamic resolution', 'Off', 'On by default: it makes the picture soft and the frame rate uneven.'],
                [
                    'Upscaling',
                    'Quality level your card supports',
                    'DLSS, FSR or similar when offered; native if you have room.'
                ],
                [
                    'NVIDIA Reflex',
                    hw.gpu === 'nvidia' ? 'Off if you stutter' : 'Not needed',
                    'Turning it off fixed stutter for many players.'
                ],
                [
                    'Texture quality',
                    hw.gpu === 'intel' ? 'Low' : 'High on 8 GB graphics memory or more, otherwise Medium'
                ],
                ['Frame rate limit', 'Your monitor’s refresh rate'],
                ['Vertical sync', 'Off']
            ]),
            ...group('Shaders', [
                ['First launch after a patch', 'Let it finish compiling', 'Closing early makes the stutter worse.'],
                [
                    'After switching renderer',
                    'Clear only that renderer’s cache',
                    'Folders are ShaderCacheD3D12 and ShaderCacheVulkan. Keep the other.'
                ]
            ]),
            ...when(hw.os === 'windows', [...group('Windows', [SYSTEM_GRAPHICS, ['Install location', 'An SSD']])])
        ],
        tips: [
            'Switch only one thing at a time: renderer, then Reflex, then dynamic resolution, so you know what fixed it.',
            'Reports on which renderer is best conflict by card and patch: trust your own testing.',
            'Update graphics drivers before changing anything else.',
            'A strict loot filter helps here too.'
        ]
    },
    {
        id: 'valorant',
        category: 'games',
        name: 'Valorant',
        tier: 'S',
        price: 'Free',
        url: 'https://playvalorant.com/',
        verdict:
            'Built to run at very high frame rates on modest PCs. The settings that matter are latency, not looks.',
        good: ['Runs well on old hardware', 'Few settings, big effect', 'NVIDIA Reflex support'],
        bad: [
            'Vanguard anti-cheat blocks Linux and needs TPM 2.0 and Secure Boot on Windows 11',
            'Overlays and some tools get blocked'
        ],
        facts: [
            ['Limited by', 'CPU and network'],
            ['Anti-cheat', 'Riot Vanguard'],
            ['Linux', 'No'],
            ['Shares', 'Vanguard with League']
        ],
        glance: 'Light · Linux: no',
        os: ['windows'],
        warnings: riotWarnings,
        settings: hw => [
            ...group('Video (Settings ➔ Video)', [
                ['Display mode', 'Fullscreen'],
                ['Vertical sync', 'Off', 'Adds latency.'],
                ['Material, detail and UI quality', 'Low'],
                ['Texture quality', hw.gpu === 'intel' ? 'Low' : 'Medium'],
                ['Vignette, bloom, distortion, cast shadows', 'Off'],
                [
                    'Anti-aliasing',
                    hw.gpu === 'intel' ? 'None' : 'MSAA 4x',
                    'None gains frames, jagged edges are harder to read at range.'
                ],
                ['Anisotropic filtering', '4x'],
                ['Improve clarity and sharpening', 'Off'],
                ['Multithreaded rendering', 'On'],
                [
                    'NVIDIA Reflex low latency',
                    hw.gpu === 'nvidia' ? 'On, or On + Boost' : 'Only on supported NVIDIA cards'
                ]
            ]),
            ...group('Mouse', [
                [
                    'Mouse acceleration (Windows)',
                    'Off',
                    'Settings ➔ Bluetooth & devices ➔ Mouse ➔ Enhance pointer precision.'
                ]
            ]),
            ...when(hw.os === 'windows', [
                ...group('Windows', [
                    SYSTEM_GRAPHICS,
                    ['Overlays (Discord, GeForce, Steam)', 'Off', 'They can clash with Vanguard.']
                ])
            ])
        ],
        tips: [
            'Vanguard starts with Windows: restart after installing it.',
            'If the game won’t start, check TPM 2.0 and Secure Boot first.',
            'A wired connection and a 144 Hz or faster display help more than any setting.',
            'Sources conflict on pro settings: copy one pro’s sensitivity and crosshair, not their graphics.'
        ]
    },
    {
        id: 'cs2',
        category: 'games',
        name: 'Counter-Strike 2',
        tier: 'A',
        price: 'Free',
        url: 'https://www.counter-strike.net/',
        verdict:
            'A competitive shooter where frame time and latency decide. It likes a fast processor, and runs natively on Linux.',
        good: ['Runs natively on Linux', 'NVIDIA Reflex and Vulkan on Linux', 'Strong, simple options'],
        bad: ['More demanding than CS:GO was', 'Many old launch options no longer work', 'macOS is not supported'],
        facts: [
            ['Limited by', 'CPU'],
            ['Anti-cheat', 'VAC'],
            ['Linux', 'Native'],
            ['Renderer', 'DirectX 11, Vulkan on Linux']
        ],
        glance: 'CPU-bound · Linux: native',
        os: ['windows', 'linux'],
        warnings: hw => [
            ...warnIf(hw.gpu === 'intel', ['Integrated graphics will manage low settings only.', 'warn']),
            ...warnIf(hw.ram > 0 && hw.ram <= 8, [
                'At 8 GB or less, close the browser: the game uses a lot of memory.',
                'warn'
            ])
        ],
        settings: hw => [
            ...group('Video', [
                ['Display mode', 'Fullscreen'],
                [
                    'Resolution',
                    'Native, or 4:3 stretched if you prefer it',
                    'Many pros use 1280 x 960 stretched: it is taste, not an advantage.'
                ],
                ['Vertical sync', 'Off'],
                [
                    'NVIDIA Reflex low latency',
                    hw.gpu === 'nvidia' ? 'Enabled' : 'Only on supported NVIDIA cards',
                    'Boost is a matter of taste.'
                ],
                ['Anti-aliasing', hw.gpu === 'intel' ? 'CMAA2' : '2x–4x MSAA'],
                ['Global shadow quality', 'Medium or High', 'Enemy shadows give them away around corners.'],
                ['Model and texture detail', 'Low to Medium'],
                [
                    'Boost player contrast',
                    'Enabled',
                    'Makes players stand out: guides disagree on whether you need it.'
                ],
                ['FidelityFX Super Resolution', 'Off', 'It softens the picture.']
            ]),
            ...group('Input and frame rate', [
                ['Raw input', 'On'],
                ['Mouse acceleration (Windows)', 'Off'],
                [
                    'Frame rate cap (fps_max)',
                    '0 (uncapped), or a little above the refresh rate',
                    'Sources disagree: uncapped is the common pick.'
                ]
            ]),
            ...when(hw.os === 'windows', [...group('Windows', [SYSTEM_GRAPHICS, ['Game Mode', 'On']])])
        ],
        tips: [
            'Keep launch options minimal: -tickrate, -novid and -d3d9ex no longer do anything.',
            'Run the in-game benchmark map after changes: it gives you a number to compare.',
            'On Linux, use the native build: no Proton needed.',
            'A strict network setup (cable, no uploads) beats frame-rate tweaks for lag.'
        ]
    },
    {
        id: 'minecraft',
        category: 'games',
        name: 'Minecraft (Java)',
        tier: 'A-',
        price: 'Paid',
        url: 'https://www.minecraft.net/',
        verdict: 'Vanilla runs poorly for what it draws. A handful of Fabric mods can double the frame rate.',
        good: ['Huge gains from free mods', 'Runs on Windows, Mac and Linux', 'Lets you set memory yourself'],
        bad: [
            'Too much memory causes stutter',
            'Mods must match the game version',
            'Bedrock Edition works differently'
        ],
        facts: [
            ['Limited by', 'CPU, memory and Java'],
            ['Mods', 'Fabric: Sodium, Lithium, Iris'],
            ['Linux', 'Native'],
            ['Edition', 'Java (not Bedrock)']
        ],
        glance: 'Mods help · Linux: native',
        warnings: hw => [
            ...warnIf(hw.ram > 0 && hw.ram <= 8, [
                'At 8 GB or less give it 2–3 GB and keep render distance low.',
                'warn'
            ]),
            ...warnIf(hw.gpu === 'intel', ['Sodium helps a lot on integrated graphics: install it first.', 'info'])
        ],
        settings: hw => [
            ...group('Mods (Fabric)', [
                ['Sodium', 'Installed', 'The big rendering gain.'],
                ['Lithium and FerriteCore', 'Installed', 'Lower processor and memory use.'],
                ['Iris', 'Installed for shaders', 'Works with Sodium.']
            ]),
            ...group('Memory (launcher ➔ Installations ➔ More options)', [
                [
                    'Allocated memory (-Xmx)',
                    hw.ram >= 32
                        ? '4–6 GB, 8 GB for big modpacks'
                        : hw.ram >= 16
                          ? '4 GB, 6 GB for big modpacks'
                          : hw.ram > 0
                            ? '2–3 GB'
                            : '4 GB',
                    'Never more than half your memory. A huge heap causes long freezes.'
                ],
                ['-Xms', 'Same as -Xmx']
            ]),
            ...group('Video settings', [
                ['Render distance', hw.gpu === 'intel' || (hw.ram > 0 && hw.ram <= 8) ? '6–8 chunks' : '10–12 chunks'],
                ['Simulation distance', '5–8 chunks'],
                ['Graphics', 'Fast'],
                ['Vertical sync', 'Off'],
                ['Max framerate', 'Refresh rate']
            ])
        ],
        tips: [
            'Download mods only from Modrinth or CurseForge, and match your game version.',
            'Java 21 is needed for recent versions: the launcher bundles it.',
            'More memory is not faster: the game stutters when the heap is too big.',
            'Bedrock Edition has its own settings and no Fabric mods.'
        ]
    }
];
