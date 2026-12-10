// Windows and driver-panel graphics settings for this card, in the order each program lists them
// and compared with the factory value. Factory values can shift slightly between driver versions.
import { escapeHtml as esc } from '../../core/dom';
import { adaptersOf } from './gpuDrivers';
import { GPU_FAMILIES, type Profile, isLegacyGpu } from './hardwareData';
import { link, list, note, step, warn } from './ui';

interface Setting {
    name: string;
    value: string;
    /** Factory value; the setting counts as changed when it differs from `value`. */
    def: string;
    why: string;
}

interface Group {
    title: string;
    items: Array<Setting | false>;
    /** Shown above the list. */
    intro?: string;
}

const NVIDIA_PANEL_URL = 'https://apps.microsoft.com/detail/9nf8h0h7wmlt';

const set = (name: string, value: string, def: string, why: string): Setting => ({ name, value, def, why });
const keep = (name: string, value: string, why: string): Setting => set(name, value, value, why);

/** The screen is driven by the integrated graphics while games run on the card. */
export function isHybrid(p: Profile): boolean {
    const g = GPU_FAMILIES[p.gpu];
    return !g.integrated && p.form === 'laptop' && (p.hybrid || g.vendor === 'nvidia');
}

const cardName = (p: Profile): string => adaptersOf(p).find(a => a.id === p.gpu)?.name ?? GPU_FAMILIES[p.gpu].name;

function windowsSettings(p: Profile): Group {
    const win11 = p.os === 'win11';
    const noHags = isLegacyGpu(p.gpu) || p.gpu === 'nv-gtx900' || p.gpu === 'intel-hd';
    const hags = 'Display ➔ Graphics ➔ Hardware-accelerated GPU scheduling (HAGS)';
    const hagsDefault = win11 ? 'On' : 'Off';
    const hagsWhy =
        'Lets the graphics card manage its own work queue instead of Windows doing it. It makes little difference to frame rate either way. Restart after changing it.';

    return {
        title: 'Windows Settings (Win + I)',
        intro: noHags
            ? note('Your graphics does not support GPU scheduling (HAGS), so that switch is missing for you.')
            : '',
        items: [
            keep(
                'Display ➔ HDR (HDR screens only)',
                'Off, on for HDR games and films',
                'Windows desktop colours often look washed out with HDR on, especially on cheaper HDR400 screens. Turn it on (Win + Alt + B) when you play or watch something made for HDR.'
            ),
            set(
                'Display ➔ Advanced display ➔ Choose a refresh rate',
                'Highest',
                '60 Hz on many screens',
                'How many pictures the screen shows each second. A 144 Hz screen left at 60 Hz looks choppy and adds delay, and Windows often does not raise it for you. Check again after installing the driver. On a laptop, 60 Hz on battery saves power.'
            ),
            !noHags &&
                (p.gpu === 'nv-rtx40'
                    ? set(
                          hags,
                          'On',
                          hagsDefault,
                          'Required for DLSS Frame Generation on your card series. Restart afterwards.'
                      )
                    : keep(hags, hagsDefault, `${hagsWhy} Keep ${hagsDefault}, and flip it only if a game stutters.`)),
            win11 &&
                set(
                    'Display ➔ Graphics ➔ Optimizations for windowed games',
                    'On',
                    'Off on many PCs',
                    'Gives games running in a window or borderless the same low delay as full screen, and lets VRR work there.'
                ),
            set(
                'Display ➔ Graphics ➔ Variable refresh rate',
                'On',
                'Off on many PCs',
                'Adds VRR to games that lack it. The switch only appears if your screen and driver support VRR.'
            ),
            isHybrid(p) &&
                set(
                    'Display ➔ Graphics ➔ add each game ➔ Options',
                    'High performance',
                    'Let Windows decide',
                    'Your laptop has two graphics chips. This makes sure the game runs on the fast one.'
                ),
            p.form === 'desktop'
                ? set(
                      'System ➔ Power ➔ Power mode',
                      'Best performance',
                      'Balanced',
                      'Stops the processor holding back for power saving. Uses a bit more electricity.'
                  )
                : set(
                      'System ➔ Power ➔ Power mode (plugged in)',
                      'Best performance',
                      'Balanced',
                      'Full speed on the charger, at the price of more heat and fan noise. Leave the battery setting alone.'
                  )
        ]
    };
}

const VSYNC_WHY =
    'V-Sync makes the card wait for the screen so you never see two half pictures (tearing). Alone it adds delay. With G-SYNC or FreeSync, “On” here only steps in at the very top of the range, so you get no tearing and almost no delay. Turn V-Sync off inside games. Without a variable-refresh screen, Off is the most responsive.';

const CAP_WHY =
    'G-SYNC and FreeSync only work while the frame rate stays below the screen’s refresh rate. Once it reaches the limit, normal V-Sync takes over and the delay jumps. Frame times wobble by a frame or two, so a cap 3 below leaves a safety margin: 141 on a 144 Hz screen, 162 on 165 Hz, 237 on 240 Hz. An in-game limiter is just as good or better.';

const cacheSetting = (p: Profile): Setting =>
    p.disk === 'hdd'
        ? keep(
              'Shader Cache Size',
              'Driver Default',
              'Games save compiled shaders here. Windows is on a hard drive, where reading a large cache can itself cause stutter.'
          )
        : set(
              'Shader Cache Size',
              '10 GB (Unlimited if you have 100 GB or more free)',
              'Driver Default',
              'Games save compiled shaders on your Windows drive. When the cache is full, old ones are thrown out and built again, which stutters. A bigger limit only uses space as it fills, so go higher if you have the room and play many big games.'
          );

function nvidia(p: Profile): Group[] {
    const id = p.gpu;
    const hybrid = isHybrid(p);
    const strong = (id === 'nv-rtx40' || id === 'nv-rtx30') && p.form === 'desktop';
    const legacy = id === 'nv-fermi' || id === 'nv-kepler';
    const textures = strong
        ? keep('Texture filtering - Quality', 'Quality', 'Your card has speed to spare, so keep the better picture.')
        : set(
              'Texture filtering - Quality',
              'High performance',
              'Quality',
              'A few extra frames for a difference that is very hard to see.'
          );
    const dynamicRange = set(
        'Output dynamic range',
        'Full',
        'Limited on many TVs and HDMI screens',
        'Limited squeezes the colours, so blacks look grey. Full is correct for computer monitors.'
    );

    if (legacy) {
        return [
            {
                title: '3D Settings ➔ Manage 3D settings ➔ Global Settings',
                items: [
                    id === 'nv-kepler'
                        ? set(
                              'Low Latency Mode',
                              'On',
                              'Off',
                              'The processor prepares fewer frames in advance, so your mouse reacts sooner.'
                          )
                        : set(
                              'Maximum pre-rendered frames',
                              '1',
                              'Use the 3D application setting',
                              'The processor prepares fewer frames in advance, so your mouse reacts sooner.'
                          ),
                    keep(
                        'Power management mode',
                        'Adaptive',
                        'Raises the clock when a game needs it. Leave your driver’s default.'
                    ),
                    textures,
                    keep('Threaded optimization', 'Auto', 'The driver decides per game.'),
                    keep('Vertical sync', 'Use the 3D application setting', 'Choose it inside each game.')
                ]
            }
        ];
    }

    const groups: Group[] = [
        {
            title: '3D Settings ➔ Manage 3D settings ➔ Global Settings',
            items: [
                keep(
                    'Image Scaling',
                    'Off',
                    'Renders below your screen’s resolution and stretches it. Native looks best; try it only if a game is too slow.'
                ),
                keep(
                    'Anisotropic filtering',
                    'Application-controlled',
                    'Keeps ground textures sharp at an angle. Set it to 16x inside each game instead.'
                ),
                keep('Antialiasing - FXAA', 'Off', 'A cheap smoothing filter that also blurs text and fine detail.'),
                keep('Antialiasing - Mode', 'Application-controlled', 'Forcing it from here breaks many modern games.'),
                set(
                    'Background Application Max Frame Rate',
                    '30 FPS',
                    'Off',
                    'Programs you are not looking at stop taking power from the game. Skip it if you watch a game on a second screen.'
                ),
                keep(
                    'CUDA - Sysmem Fallback Policy',
                    'Driver Default',
                    'Matters for AI and video programs. Forbidding fallback can crash them when video memory runs out.'
                ),
                keep(
                    'DSR - Factors',
                    'Off',
                    'Renders above your resolution and shrinks it: sharper, but very expensive.'
                ),
                set(
                    'Low Latency Mode',
                    'On',
                    'Off',
                    'The processor prepares fewer frames in advance, so your mouse reacts sooner. Games with NVIDIA Reflex handle this better themselves: turn Reflex on there.'
                ),
                set('Max Frame Rate', '3 below refresh rate (G-SYNC only)', 'Off', CAP_WHY),
                keep(
                    'Power management mode',
                    'Normal',
                    'Normal already runs full speed in games. “Prefer maximum performance” on everything mostly adds heat and noise at the desktop.'
                ),
                !hybrid &&
                    set(
                        'Preferred refresh rate',
                        'Highest available',
                        'Application-controlled',
                        'Stops older games dropping your screen to 60 Hz.'
                    ),
                cacheSetting(p),
                keep('Texture filtering - Negative LOD bias', 'Allow', 'Lets games sharpen their own textures.'),
                textures,
                keep(
                    'Threaded optimization',
                    'Auto',
                    'Spreads driver work over processor cores; the driver knows which games benefit.'
                ),
                keep('Triple buffering', 'Off', 'Only affects OpenGL games with V-Sync, and adds delay.'),
                set('Vertical sync', 'On with G-SYNC, otherwise Off', 'Use the 3D application setting', VSYNC_WHY),
                keep('Virtual Reality pre-rendered frames', '1', 'VR only, and already the lowest delay.'),
                keep('Vulkan/OpenGL present method', 'Auto', 'The driver picks the right one.')
            ]
        }
    ];

    if (!hybrid) {
        groups.push({
            title: 'Display ➔ Change resolution',
            intro: note('Pick “Use NVIDIA color settings” further down the page to see these.'),
            items: [
                keep(
                    'Output color format',
                    'RGB',
                    'Full colour for every pixel. Anything else (YCbCr 4:2:2) blurs coloured text; use it only if a TV cannot do RGB at your refresh rate.'
                ),
                set(
                    'Output color depth',
                    'Highest offered (10 bpc, else 8)',
                    '8 bpc',
                    'More shades per colour means smoother skies and shadows, on screens that really support 10-bit or HDR. If only 8 bpc is listed, your screen or cable cannot do more: never lower the refresh rate to get 10.'
                ),
                dynamicRange
            ]
        });
        groups.push({
            title: 'Display ➔ Set up G-SYNC',
            intro: note(
                id === 'nv-gtx900'
                    ? '<strong>Only if your monitor has a built-in G-SYNC module.</strong> Cards of your generation cannot use FreeSync (“G-SYNC Compatible”) screens. With any other monitor, leave this off and set Vertical sync and Max Frame Rate above to Off.'
                    : '<strong>Only if your screen has G-SYNC or FreeSync (Adaptive Sync).</strong> It makes the screen refresh exactly when the card has a new picture, which removes tearing and stutter at no performance cost. Without such a screen there is nothing to enable: leave Vertical sync and Max Frame Rate above Off. Turn it off again if your screen flickers in dark scenes (some VA and OLED panels do).'
            ),
            items: [
                set(
                    'Enable G-SYNC, G-SYNC Compatible',
                    'Ticked, for full screen',
                    'Unticked on most FreeSync screens',
                    'First turn on Adaptive Sync / FreeSync in the monitor’s own button menu, or the option will not appear.'
                )
            ]
        });
    }
    return groups;
}

function amd(p: Profile): Group[] {
    const id = p.gpu;
    const name = cardName(p);
    const g = GPU_FAMILIES[id];
    const rdnaIgpu = id === 'amd-igpu' && /\b\d{3}m\b/i.test(name);
    const rdna = id === 'amd-new' || id === 'amd-rx6000' || id === 'amd-rx5000' || rdnaIgpu;
    const frameGen = id === 'amd-new' || id === 'amd-rx6000' || rdnaIgpu;
    const strong = (id === 'amd-new' || id === 'amd-rx6000') && p.form === 'desktop';

    return [
        {
            title: 'AMD Software ➔ Gaming ➔ Graphics',
            items: [
                rdna &&
                    keep(
                        'Radeon Super Resolution',
                        'Disabled',
                        'Renders below your screen’s resolution and stretches it. Try it only if a game is too slow.'
                    ),
                /rx ?9\d{3}/i.test(name) &&
                    set(
                        'AMD FSR upscaling',
                        'Enabled',
                        'Disabled',
                        'Upgrades supported FSR games to the much sharper FSR 4.'
                    ),
                frameGen &&
                    keep(
                        'AMD Fluid Motion Frames',
                        'Disabled',
                        'Draws extra in-between frames: looks smoother but responds slower. Fine for slow single-player games, bad for shooters.'
                    ),
                set(
                    'Radeon Anti-Lag',
                    'Enabled',
                    'Disabled',
                    'The processor prepares fewer frames in advance, so your mouse reacts sooner. If a game has its own Anti-Lag 2 option, use that too.'
                ),
                keep('Radeon Boost', 'Disabled', 'Lowers resolution while you turn the camera.'),
                keep(
                    'Radeon Chill',
                    'Disabled',
                    'Lowers the frame rate when you move less. Handy on a laptop, annoying for shooters.'
                ),
                keep('Radeon Image Sharpening', 'Disabled', 'Add it later, in small steps, if games look soft.'),
                keep(
                    'Radeon Enhanced Sync',
                    'Disabled',
                    'An alternative to V-Sync that can cause stutter or black flashes.'
                ),
                set(
                    'Wait for Vertical Refresh',
                    'Always on with FreeSync, otherwise Off',
                    'Off, unless application specifies',
                    VSYNC_WHY
                ),
                set(
                    'Frame Rate Target Control (if shown)',
                    '3 below refresh rate (FreeSync only)',
                    'Off',
                    `${CAP_WHY} If your version has no such slider, use the game’s own limit.`
                ),
                g.rebar &&
                    !g.integrated &&
                    keep(
                        'Smart Access Memory',
                        'Enabled',
                        'On by itself once Resizable BAR is set in the BIOS. If it shows off, check the BIOS.'
                    )
            ]
        },
        {
            title: 'Gaming ➔ Graphics ➔ Advanced',
            items: [
                keep('Anti-Aliasing', 'Use application settings', 'Forcing it from here breaks many modern games.'),
                keep('Morphological Anti-Aliasing', 'Disabled', 'Blurs text and fine detail.'),
                keep('Anisotropic Filtering', 'Disabled', 'Set it to 16x inside each game instead.'),
                strong
                    ? keep(
                          'Texture Filtering Quality',
                          'Standard',
                          'Your card has speed to spare, so keep the better picture.'
                      )
                    : set(
                          'Texture Filtering Quality',
                          'Performance',
                          'Standard',
                          'A few extra frames for a difference that is very hard to see.'
                      ),
                keep('Surface Format Optimization', 'Enabled', 'Free performance with no visible loss.'),
                keep('Tessellation Mode', 'AMD optimized', 'Stops games wasting power on detail too small to see.')
            ]
        },
        {
            title: 'Gaming ➔ Display',
            items: [
                !g.integrated &&
                    keep(
                        'AMD FreeSync',
                        'Enabled',
                        'The screen refreshes when the card has a new picture: no tearing, no extra cost. Needs a FreeSync screen with it switched on in the monitor’s own menu. Turn it off only if the screen flickers.'
                    ),
                set(
                    'Color Depth',
                    'Highest offered (10 bpc, else 8)',
                    '8 bpc',
                    'Smoother skies and shadows on real 10-bit or HDR screens. Never lower the refresh rate to get it.'
                ),
                set(
                    'Pixel Format',
                    'RGB 4:4:4 Full',
                    'Limited on many TVs and HDMI screens',
                    'Fixes greyish blacks and blurry coloured text.'
                ),
                p.form === 'laptop' &&
                    set(
                        'Vari-Bright',
                        'Disabled',
                        'Enabled',
                        'Stops the screen changing colour and brightness on battery. Costs a little battery time.'
                    )
            ]
        }
    ];
}

function intel(p: Profile): Group[] {
    const arc = p.gpu === 'intel-arc' || p.cpu === 'intel-ultra';
    return [
        {
            title: 'Intel Graphics Software ➔ Graphics',
            items: [
                arc &&
                    set(
                        'Low Latency Mode',
                        'On',
                        'Off',
                        'Your mouse reacts sooner. Use On, not On + Boost, which has caused crashes. XeLL inside a game is even better.'
                    ),
                arc && keep('Frame Synchronization', 'Application choice', 'Choose V-Sync inside each game.')
            ]
        },
        {
            title: 'Intel Graphics Software ➔ Display',
            items: [
                keep(
                    'Adaptive Sync (VRR)',
                    'Enabled',
                    'The screen refreshes when a new picture is ready: no tearing. Needs a screen that supports it.'
                ),
                set('Quantization range', 'Full', 'Limited on many TVs and HDMI screens', 'Fixes greyish blacks.'),
                p.form === 'laptop' &&
                    set(
                        'Display power saving',
                        'Off',
                        'On',
                        'Stops brightness and colour shifting on battery. Costs a little battery time.'
                    ),
                p.form === 'laptop' &&
                    keep(
                        'Panel Self Refresh',
                        'On',
                        'Saves battery. Turn it off only if the screen flickers or stutters.'
                    )
            ]
        }
    ];
}

const settingsOf = (group: Group): Setting[] => group.items.filter((s): s is Setting => Boolean(s));

const row = (s: Setting): string => {
    const changed = s.value !== s.def;
    return `<li class="wo-set${changed ? ' is-changed' : ''}">
        <div class="wo-row"><strong>${s.name}</strong><span class="wo-set-value">${s.value}</span></div>
        <div class="wo-set-state">${changed ? `Change this (default: ${s.def})` : 'Default: leave it'}</div>
        <div>${s.why}</div>
    </li>`;
};

/** How to get the settings app, which a driver-only install may not include. */
function openPanel(p: Profile): string {
    const g = GPU_FAMILIES[p.gpu];
    if (g.vendor === 'nvidia') {
        if (p.gpu === 'nv-fermi' || p.gpu === 'nv-kepler') {
            return note(
                'Right-click the desktop ➔ <strong>NVIDIA Control Panel</strong>. Press <strong>Apply</strong> after changing.'
            );
        }
        return `${list(
            [
                'Go online and install <strong>NVIDIA Control Panel</strong> from the Microsoft Store. It is free, without the NVIDIA App; since May 2026 drivers no longer include it.',
                'Right-click the desktop ➔ <strong>NVIDIA Control Panel</strong>. The settings below are in the same order as in the program. Press <strong>Apply</strong> after changing.',
                'Skip any line your driver does not show.'
            ],
            'ol'
        )}<div class="links-action-bar">${link('NVIDIA Control Panel (Store)', NVIDIA_PANEL_URL)}</div>`;
    }
    if (g.vendor === 'amd') {
        return note(
            'Right-click the desktop ➔ <strong>AMD Software</strong> (older drivers: Radeon Settings). Skip any line your card does not show.'
        );
    }
    return note(
        'Open <strong>Intel Graphics Software</strong> (older drivers: Graphics Command Center) from Start. Skip any line your version does not show.'
    );
}

function extras(p: Profile): string {
    const hybrid = isHybrid(p)
        ? warn(
              '<strong>Why no G-SYNC or colour settings?</strong> On most laptops with two graphics chips the screen is wired to the built-in one, so those pages are missing in the NVIDIA panel. If yours shows “Set up G-SYNC”, enable it.',
              'info'
          )
        : '';
    const dlss = ['nv-rtx40', 'nv-rtx30', 'nv-rtx20'].includes(p.gpu)
        ? note(
              'DLSS and Reflex are switched on inside each game. Only the NVIDIA App can force a newer DLSS version or Smooth Motion; install it only if you want that.'
          )
        : '';
    return hybrid + dlss;
}

export function renderGraphicsSettings(p: Profile): string {
    const g = GPU_FAMILIES[p.gpu];
    const hasPanel = g.vendor !== 'unknown' && p.gpu !== 'intel-hd' && p.gpu !== 'amd-terascale';
    const vendor = g.vendor === 'nvidia' ? nvidia : g.vendor === 'amd' ? amd : intel;
    const groups = [windowsSettings(p), ...(hasPanel ? vendor(p) : [])];
    const changes = groups.flatMap(settingsOf).filter(s => s.value !== s.def).length;

    const html = groups
        .map((group, i) => {
            const rows = settingsOf(group);
            if (!rows.length) return '';
            return `${i === 1 ? openPanel(p) : ''}<div class="wo-subhead">${group.title}</div>${group.intro ?? ''}<ul class="wo-sets">${rows.map(row).join('')}</ul>`;
        })
        .join('');

    return step(
        `5. Display and graphics settings: ${esc(cardName(p))}`,
        `${note(`<strong>${changes} settings to change.</strong> Those have a white line on the left. The others are already right and are listed so you can check them.`)}
        ${html}
        ${hasPanel ? extras(p) : note('Your graphics has no settings app worth changing. The Windows settings above are enough.')}`
    );
}
