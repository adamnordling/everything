// Every setting worth changing, grouped the way the TV's own menus are. Names move between software updates.
import type { BrandId, PlatformId } from './data';
import type { Trait } from './models';

/** What to set it to, and a reason only where the name does not say it. */
export type Setting = [name: string, value: string, why?: string];

export interface Group {
    title: string;
    path: string;
    items: Setting[];
}

export interface Tv {
    brand: BrandId;
    platform: PlatformId;
    box: boolean;
    has: (trait: Trait) => boolean;
}

const when = (condition: boolean, ...items: Setting[]): Setting[] => (condition ? items : []);

/** Picture menus differ by make, even between makes that share the same software. */
const PICTURE: Partial<Record<BrandId, { path: string; items: Setting[] }>> = {
    samsung: {
        path: 'Settings ➔ Picture ➔ Expert Settings',
        items: [
            ['Picture Mode', 'Filmmaker', 'Or Movie. Dynamic and Standard distort colour.'],
            ['Intelligent / AI Mode', 'Off'],
            ['Brightness Optimization', 'Off', 'Stops the picture dimming by itself.'],
            ['Power and Energy Saving', 'Off'],
            ['Contrast', '45–50'],
            ['Sharpness', '0'],
            ['Colour', '25'],
            ['Colour Tone', 'Warm2'],
            ['Gamma', 'BT.1886'],
            ['Shadow Detail', '0'],
            ['Picture Clarity', 'Off', 'Motion smoothing. Auto Motion Plus on older sets.'],
            ['LED Clear Motion', 'Off'],
            ['Contrast Enhancer', 'Off'],
            ['Colour Space', 'Auto']
        ]
    },
    lg: {
        path: 'Settings ➔ Picture ➔ Advanced Settings',
        items: [
            ['Picture Mode', 'Filmmaker', 'Or Cinema. Set it again for HDR and Dolby Vision.'],
            ['AI Picture / AI Brightness', 'Off'],
            ['Energy Saving', 'Off'],
            ['Sharpness', '0'],
            ['Colour Temperature', 'Warm 50'],
            ['TruMotion', 'Off', 'Motion smoothing.'],
            ['Real Cinema', 'On', 'Plays 24 fps films without judder.'],
            ['Auto Dynamic Contrast', 'Off'],
            ['Super Resolution', 'Off'],
            ['Smooth Gradation', 'Off'],
            ['Noise Reduction and MPEG Noise Reduction', 'Off'],
            ['Black Level', 'Auto']
        ]
    },
    sony: {
        path: 'Settings ➔ Display & Sound ➔ Picture',
        items: [
            ['Picture mode', 'Professional', 'Or Cinema.'],
            ['Light sensor', 'Off'],
            ['Colour temperature', 'Expert 1'],
            ['Motionflow', 'Off', 'Motion smoothing.'],
            ['CineMotion', 'High'],
            ['Reality Creation', 'Off', 'Auto is fine for old, low-resolution sources.'],
            ['Advanced contrast enhancer', 'Off'],
            ['Live Colour', 'Off'],
            ['Smooth gradation', 'Off']
        ]
    },
    tcl: {
        path: 'Settings ➔ Display & Sound ➔ Picture',
        items: [
            ['Picture mode', 'Movie', 'Or Filmmaker if listed.'],
            ['Motion clarity', 'Off', 'Motion smoothing.'],
            ['Dynamic contrast', 'Off'],
            ['Colour temperature', 'Warm'],
            ['Sharpness', '0–10'],
            ['Noise reduction', 'Off']
        ]
    },
    hisense: {
        path: 'Settings ➔ Picture',
        items: [
            ['Picture mode', 'Filmmaker', 'Or Theater.'],
            ['Motion enhancement', 'Off', 'Motion smoothing.'],
            ['Adaptive contrast', 'Off'],
            ['Super resolution', 'Off'],
            ['Colour temperature', 'Warm'],
            ['Noise reduction', 'Off']
        ]
    },
    philips: {
        path: 'Settings ➔ Picture',
        items: [
            ['Picture style', 'Movie', 'Or Filmmaker.'],
            ['Perfect Natural Motion / Motion style', 'Off', 'Motion smoothing.'],
            ['Ultra Resolution', 'Off'],
            ['Colour enhancement', 'Off'],
            ['Light sensor', 'Off'],
            ['Colour temperature', 'Warm']
        ]
    }
};

const GENERIC_PICTURE: Setting[] = [
    ['Picture mode', 'Movie', 'Or Filmmaker or Cinema.'],
    ['Motion smoothing', 'Off'],
    ['Sharpness', 'Low or 0'],
    ['Colour temperature', 'Warm'],
    ['Dynamic contrast and noise reduction', 'Off'],
    ['Eco / ambient light dimming', 'Off']
];

function pictureGroups(tv: Tv): Group[] {
    if (tv.box) return [];
    const picture = PICTURE[tv.brand] ?? { path: 'Settings ➔ Picture', items: GENERIC_PICTURE };
    return [
        {
            title: 'Picture',
            path: picture.path,
            items: [
                ...picture.items,
                [
                    'HDMI signal format',
                    'Enhanced',
                    'Per input; needed for 4K HDR. Called Input Signal Plus or Deep Colour on some.'
                ],
                ...when(tv.has('lcd'), [
                    'Local dimming',
                    'High',
                    'If offered. Use Medium if you see halos around subtitles.'
                ]),
                ...when(
                    tv.has('oled'),
                    ['Pixel shift / Screen move', 'On'],
                    ['Logo dimming', 'On', 'Protects against burn-in.']
                ),
                ...when(tv.has('frame'), ['Art Mode motion sensor', 'On', 'Turns the art off in an empty room.']),
                ...when(
                    tv.has('ambilight'),
                    ['Ambilight style', 'Follow video'],
                    ['Ambilight wall colour', 'Match your wall']
                )
            ]
        },
        {
            title: 'Gaming input',
            path: 'The picture or game menu, on the console’s HDMI port',
            items: [
                ['Game mode / Auto low latency', 'On'],
                ['Motion smoothing in games', 'Off'],
                ...when(tv.has('hfr'), ['VRR / FreeSync', 'On'], ['120 Hz', 'On', 'Turn it on in the console too.'])
            ]
        }
    ];
}

/** What a streaming box sends to the TV. */
const OUTPUT: Partial<Record<PlatformId, Group>> = {
    tvos: {
        title: 'Video and audio',
        path: 'Settings ➔ Video and Audio',
        items: [
            ['Format', '4K SDR', 'Match Content switches to HDR only for HDR material.'],
            ['Match Content: dynamic range', 'On'],
            ['Match Content: frame rate', 'On'],
            ['Chroma', '4:2:0'],
            ['Audio format', 'Auto'],
            ['Enhance Dialogue', 'On', 'If voices are quiet.']
        ]
    },
    firetv: {
        title: 'Display and sound',
        path: 'Settings ➔ Display & Sounds',
        items: [
            ['Video resolution', 'Auto'],
            ['Match original frame rate', 'On'],
            ['Dynamic range', 'Adaptive', 'Avoids forcing HDR on normal video.'],
            ['Surround sound', 'Best available'],
            ['Navigation sounds', 'Off']
        ]
    },
    vega: {
        title: 'Display and sound',
        path: 'Settings ➔ Display & Sounds',
        items: [
            ['Video resolution', 'Auto'],
            ['Match original frame rate', 'On', 'If offered.'],
            ['Surround sound', 'Best available']
        ]
    },
    roku: {
        title: 'Display and sound',
        path: 'Settings',
        items: [
            ['Display type', 'Best your TV supports'],
            ['Advanced display settings: auto-adjust refresh rate', 'On'],
            ['Audio ➔ Audio mode', 'Auto']
        ]
    },
    google: {
        title: 'Display and sound',
        path: 'Settings ➔ Display & Sound',
        items: [
            ['Resolution', 'Best your TV supports'],
            ['Match content frame rate', 'On'],
            ['Match content dynamic range', 'On', 'If offered.'],
            ['Surround sound', 'Auto'],
            ['System sounds', 'Off']
        ]
    }
};

function soundGroup(tv: Tv): Group {
    const names: Partial<Record<BrandId, Setting[]>> = {
        samsung: [
            ['Sound Mode', 'Standard', 'Adaptive Sound changes the tone by itself.'],
            ['HDMI-eARC Mode', 'Auto'],
            ['Digital Output Audio Format', 'Pass-through'],
            ['Anynet+ (HDMI-CEC)', 'On']
        ],
        lg: [
            ['Sound Mode', 'Standard'],
            ['AI Sound', 'Off'],
            ['eARC support', 'On'],
            ['Digital Sound Output', 'Pass Through'],
            ['SIMPLINK (HDMI-CEC)', 'On']
        ],
        sony: [
            ['eARC mode', 'Auto'],
            ['Digital audio out', 'Auto 1'],
            ['Pass-through mode', 'Auto'],
            ['BRAVIA Sync (HDMI-CEC)', 'On']
        ]
    };
    return {
        title: 'Sound',
        path: 'Settings ➔ Sound',
        items: [
            ...(names[tv.brand] ?? [
                ['eARC / ARC', 'On'],
                ['Digital output', 'Auto or Pass-through'],
                ['HDMI-CEC', 'On']
            ]),
            ['Dialogue / voice enhancement', 'On', 'Only if speech is hard to hear.']
        ]
    };
}

const SOFTWARE: Record<PlatformId, Group[]> = {
    tizen: [
        {
            title: 'Privacy',
            path: 'Settings ➔ Terms & Privacy (or Privacy Choices)',
            items: [
                ['Viewing Information Services', 'Off', 'Recognises everything on screen.'],
                ['Interest-Based Advertising', 'Off'],
                ['Voice Recognition Services', 'Off', 'Unless you use voice.']
            ]
        },
        {
            title: 'Home screen and system',
            path: 'Settings ➔ General (Smart Features on some)',
            items: [
                ['Autorun Smart Hub', 'Off'],
                ['Autorun last app', 'Off'],
                ['Autoplay previews', 'Off'],
                ['Samsung TV Plus autorun', 'Off'],
                ['Voice wake-up', 'Off'],
                ['IP Remote', 'Off', 'Unless a phone or home system controls the TV.'],
                ['Power on with mobile', 'Off', 'Unless you use it.'],
                ['Auto power off', '4 hours'],
                ['PIN', 'Change from 0000'],
                ['Support ➔ Software Update ➔ Auto update', 'On']
            ]
        }
    ],
    webos: [
        {
            title: 'Privacy and ads',
            path: 'All Settings ➔ General ➔ System ➔ Additional Settings',
            items: [
                ['Live Plus', 'Off', 'Recognises everything on screen.'],
                ['Home promotion', 'Off'],
                ['Content recommendation', 'Off'],
                ['Screen saver promotion', 'Off'],
                ['Advertisement ➔ Limit ad tracking', 'On']
            ]
        },
        {
            title: 'User agreements',
            path: 'Support ➔ Privacy & Terms',
            items: [
                ['Viewing Information', 'Off'],
                ['Interest-based advertising', 'Off'],
                ['Voice information', 'Off', 'Unless you use voice.']
            ]
        },
        {
            title: 'System',
            path: 'All Settings ➔ General',
            items: [
                ['AI recommendations', 'Off'],
                ['Home auto launch', 'Off'],
                ['Quick Start+', 'On', 'Faster start for a little standby power.'],
                ['Turn on via Wi-Fi / mobile', 'Off', 'Unless you use it.'],
                ['Auto power off', 'On'],
                ['Automatic software updates', 'On']
            ]
        }
    ],
    google: [
        {
            title: 'Home screen',
            path: 'Settings ➔ Accounts, or the home screen settings',
            items: [
                ['Apps only mode', 'On', 'Removes recommendations and ads (Google TV).'],
                ['Video previews', 'Off'],
                ['Preview audio', 'Off']
            ]
        },
        {
            title: 'Privacy',
            path: 'Settings ➔ Privacy (or Device Preferences)',
            items: [
                ['Samba Interactive TV', 'Off', 'If listed. Recognises what you watch.'],
                ['Usage and diagnostics', 'Off'],
                ['Ads ➔ Delete advertising ID', 'Done'],
                ['Location', 'Off'],
                ['Assistant microphone', 'Off', 'Unless you use voice.'],
                ['Apps ➔ Security: unknown sources', 'Off']
            ]
        },
        {
            title: 'System',
            path: 'Settings ➔ System',
            items: [
                ['Play Store ➔ auto-update apps', 'On'],
                ['Power and energy ➔ turn off after inactivity', 'On'],
                ['Network: Wi-Fi and Bluetooth scanning', 'Off']
            ]
        },
        {
            title: 'Developer options',
            path: 'About ➔ press “Android TV OS build” seven times, then System ➔ Developer options',
            items: [
                ['Window animation scale', '0.5×', 'Menus feel much quicker.'],
                ['Transition animation scale', '0.5×'],
                ['Animator duration scale', '0.5×'],
                ['Background process limit', 'Standard', 'Leave it.'],
                ['USB and wireless debugging', 'Off', 'Only on while using a computer.']
            ]
        }
    ],
    firetv: [
        {
            title: 'Privacy',
            path: 'Settings ➔ Preferences ➔ Privacy Settings',
            items: [
                ['Automatic Content Recognition', 'Off'],
                ['Device usage data', 'Off'],
                ['Collect app usage data', 'Off'],
                ['Interest-based ads', 'Off']
            ]
        },
        {
            title: 'Home screen and system',
            path: 'Settings ➔ Preferences',
            items: [
                ['Featured content: video autoplay', 'Off'],
                ['Featured content: audio autoplay', 'Off'],
                ['Notifications: do not interrupt', 'On'],
                ['Data monitoring', 'Off'],
                ['Applications ➔ Appstore ➔ automatic updates', 'On'],
                ['My Fire TV ➔ Developer Options ➔ ADB debugging', 'Off'],
                ['Developer Options ➔ unknown apps', 'Off']
            ]
        }
    ],
    vega: [
        {
            title: 'Privacy and home screen',
            path: 'Settings ➔ Preferences',
            items: [
                ['Automatic Content Recognition', 'Off'],
                ['Usage data', 'Off'],
                ['Interest-based ads', 'Off'],
                ['Featured content autoplay', 'Off'],
                ['Notifications', 'Off']
            ]
        }
    ],
    roku: [
        {
            title: 'Privacy',
            path: 'Settings ➔ Privacy',
            items: [
                ['Smart TV Experience ➔ Use info from TV inputs', 'Off', 'Roku TVs only.'],
                ['Advertising ➔ personalised ads', 'Off'],
                ['Microphone ➔ channel access', 'Never']
            ]
        },
        {
            title: 'Home screen and system',
            path: 'Settings',
            items: [
                ['Home screen ➔ Movie and TV store', 'Hide'],
                ['Home screen ➔ other promoted rows', 'Hide'],
                ['System ➔ Advanced ➔ Control by mobile apps', 'Limited'],
                ['System ➔ Power ➔ Auto power savings', 'On'],
                ['System ➔ Software update', 'Check now']
            ]
        }
    ],
    tvos: [
        {
            title: 'Privacy and previews',
            path: 'Settings',
            items: [
                ['General ➔ Privacy ➔ Allow apps to ask to track', 'Off'],
                ['General ➔ Privacy ➔ analytics sharing', 'Off'],
                ['General ➔ Privacy ➔ personalised ads', 'Off'],
                ['Accessibility ➔ Motion ➔ auto-play video previews', 'Off'],
                ['Accessibility ➔ Motion ➔ Reduce Motion', 'On', 'Snappier menus.'],
                ['AirPlay ➔ require password', 'On', 'Stops others on the network casting.']
            ]
        },
        {
            title: 'System',
            path: 'Settings',
            items: [
                ['Apps ➔ automatically update apps', 'On'],
                ['Apps ➔ offload unused apps', 'On'],
                ['System ➔ Software Updates ➔ automatically update', 'On'],
                ['System ➔ Sleep after', '1 hour']
            ]
        }
    ],
    vidaa: [
        {
            title: 'Privacy and system',
            path: 'Settings ➔ System / Support',
            items: [
                ['Viewing information / Enhanced viewing', 'Off', 'Recognises what you watch.'],
                ['Personalised advertising', 'Off'],
                ['Voice assistant microphone', 'Off', 'Unless you use voice.'],
                ['Automatic system update', 'On'],
                ['Auto power off', 'On']
            ]
        }
    ],
    titan: [
        {
            title: 'Privacy and system',
            path: 'Settings ➔ Privacy and System',
            items: [
                ['Viewing data', 'Off'],
                ['Personalised ads', 'Off'],
                ['Analytics', 'Off'],
                ['Automatic software update', 'On']
            ]
        }
    ],
    smartcast: [
        {
            title: 'Privacy and system',
            path: 'Menu ➔ System ➔ Reset & Admin (or Admin & Privacy)',
            items: [
                ['Viewing Data', 'Off', 'Recognises what you watch.'],
                ['Personalised advertising', 'Off'],
                ['Power mode', 'Eco', 'Turn off quick start if you do not mind a slower start.']
            ]
        }
    ],
    other: [
        {
            title: 'Privacy and system',
            path: 'Settings ➔ Privacy / System',
            items: [
                ['Viewing data / content recognition', 'Off'],
                ['Personalised ads', 'Off'],
                ['Automatic updates', 'On']
            ]
        }
    ]
};

export function settingsFor(tv: Tv): Group[] {
    const output = tv.box ? OUTPUT[tv.platform] : undefined;
    return [...pictureGroups(tv), output ?? soundGroup(tv), ...SOFTWARE[tv.platform]];
}
