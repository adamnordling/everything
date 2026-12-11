// The picker and one renderer per section of the view.
import { command, link, list, note, step, undo, warn } from '../windowsOptimization/ui';
import { type Goal, type Profile, AGES, BRANDS, COMMON_BLOAT, GOALS, LEVELS } from './data';
import { LOGO_PATHS } from './logos';

const isIphone = (p: Profile): boolean => p.brand === 'iphone';
const wants = (p: Profile, goal: Goal): boolean => p.goals.includes(goal);

const chip = (key: string, label: string, active: boolean): string =>
    `<button type="button" class="preset-chip-btn${active ? ' active' : ''}" aria-pressed="${String(active)}" data-pick="${key}">${label}</button>`;

const logo = ([key, color]: [string, string]): string =>
    `<svg class="lo-logo" viewBox="0 0 24 24" fill="${color}" aria-hidden="true"><path d="${LOGO_PATHS[key] ?? ''}"/></svg>`;

const question = (title: string, prefix: string, options: Record<string, string>, active: (id: string) => boolean): string =>
    `<div class="lo-chips" role="group" aria-label="${title}">
        <span class="wo-step-title">${title}</span>
        ${Object.entries(options)
            .map(([id, label]) => chip(`${prefix}:${id}`, label, active(id)))
            .join('')}
    </div>`;

export function renderPicker(p: Profile): string {
    const brands = Object.fromEntries(
        Object.entries(BRANDS).map(([id, b]) => [id, `<span class="po-brand">${logo(b.logo)}${b.name}</span>`])
    );
    const b = BRANDS[p.brand];
    return `
        ${question('Which phone do you have?', 'brand', brands, id => p.brand === id)}
        ${question('What matters most? Pick any.', 'goal', GOALS, id => p.goals.includes(id as Goal))}
        ${isIphone(p) ? '' : question('How far will you go?', 'level', LEVELS, id => p.level === id)}
        ${question('How old is it?', 'age', AGES, id => p.age === id)}
        ${note(`<strong>${b.name}</strong> (${b.software}): ${b.about}`)}`;
}

export function renderPrepare(p: Profile): string {
    return [
        step(
            'Back up first',
            list(
                isIphone(p)
                    ? [
                          'Settings ➔ your name ➔ iCloud ➔ iCloud Backup ➔ Back Up Now, or back up to a computer.',
                          'Check that photos are really synced or copied somewhere else.',
                          'Make sure you know your Apple Account password and have a second trusted number.'
                      ]
                    : [
                          'Settings ➔ Google ➔ Backup: back up now. Use your maker’s backup tool too if it has one.',
                          'Copy photos and downloads to a computer or cloud storage.',
                          'Move 2FA codes safely: export from your authenticator and save recovery codes.'
                      ]
            )
        ),
        step(
            'Update',
            list([
                isIphone(p)
                    ? 'Settings ➔ General ➔ Software Update. Turn automatic updates on.'
                    : 'Install the system update (Settings ➔ Software update or System) and the Google Play system update (Security & privacy).',
                'Update all apps in the app store.',
                'No security updates any more? Treat banking and passwords on that phone with care, and plan a replacement.',
                'Restart after updating. Give it a day before judging battery life, as it re-indexes in the background.'
            ])
        )
    ].join('');
}

function removal(p: Profile): string {
    const b = BRANDS[p.brand];
    const packages = [...b.bloat, ...COMMON_BLOAT];
    const rows = packages
        .map(
            ([pkg, what]) =>
                `<div class="wo-download"><span><strong>${what}</strong><small>${pkg}</small></span><div class="links-action-bar"><button type="button" class="btn-action-pill copy-btn-trigger" data-copy="adb shell pm uninstall --user 0 ${pkg}">Remove</button><button type="button" class="btn-text-link copy-btn-trigger" data-copy="adb shell cmd package install-existing ${pkg}">Restore</button></div></div>`
        )
        .join('');

    return [
        step(
            'Set up ADB on a computer',
            `${list(
                [
                    'Download Google’s <strong>platform-tools</strong> and unzip it.',
                    'On the phone, turn on developer options (see section 7), then <strong>USB debugging</strong>.',
                    'Connect by USB, open a terminal in the unzipped folder, run the command below and accept the prompt on the phone.'
                ],
                'ol'
            )}
            ${command('Terminal on your computer', 'adb devices')}
            ${note('On Windows PowerShell or macOS, type <code>./adb</code> instead of <code>adb</code> unless it is on your PATH.')}
            <div class="links-action-bar">${link('platform-tools', 'https://developer.android.com/tools/releases/platform-tools')}${link('Universal Android Debloater', 'https://github.com/Universal-Debloater-Alliance/universal-android-debloater-next-generation')}</div>`
        ),
        step(
            'Remove preinstalled apps',
            `${warn('Remove only what you recognise, a few at a time, and restart in between. This hides the app for your user; a factory reset or the Restore button brings it back.')}
            ${note('Each button copies one command. A “not installed” answer just means your model does not have it.')}
            ${rows}
            ${note('See every package on your phone with <code>adb shell pm list packages</code>. Never remove something because its name merely looks unimportant.')}
            ${undo('Turn USB debugging off when you are done.')}`
        )
    ].join('');
}

export function renderBloat(p: Profile): string {
    if (isIphone(p)) {
        return step(
            'Tidy the apps',
            list([
                'Delete Apple apps you do not use: hold the icon ➔ Remove App ➔ Delete App.',
                'Settings ➔ General ➔ iPhone Storage shows what to delete, and can offload unused apps.',
                'Move rarely used apps to the App Library and keep one or two home screens.',
                'Settings ➔ Apps ➔ the app: switch off Background App Refresh, location and notifications you do not need.'
            ])
        );
    }
    const settings = step(
        'Without a computer',
        list([
            'Settings ➔ Apps: <strong>Uninstall</strong> what you can, and <strong>Disable</strong> what you cannot.',
            'Hold a promoted app’s notification and switch that category off.',
            'In the Play Store, turn off auto-updates for apps you keep only because you cannot remove them.',
            'Check app drawer and folder settings for “suggested” or “recommended” apps.'
        ])
    );
    if (p.level === 'computer') return settings + removal(p);
    return (
        settings +
        step(
            'Remove more',
            note('Choose <strong>I can use a computer</strong> at the top to get safe, reversible removal commands for your phone.')
        )
    );
}

export function renderBattery(p: Profile): string {
    const b = BRANDS[p.brand];
    const general = isIphone(p)
        ? [
              'Settings ➔ Battery shows which apps use the most.',
              'Settings ➔ Battery ➔ Charging: keep Optimised Battery Charging on.',
              'Use Low Power Mode when it matters, and Adaptive Power if your model offers it.',
              'Set Location Services to “While Using” and turn off Background App Refresh for heavy apps.'
          ]
        : [
              'Settings ➔ Battery shows which apps use the most. Restrict only those you can live without in the background.',
              `Background limits on your phone: <strong>${b.background}</strong>.`,
              'Keep Adaptive Battery on.',
              'Check which apps have “Allow all the time” location access.'
          ];

    return [
        step(
            'The settings that matter',
            list([
                ...general,
                'Screen brightness, refresh rate and timeout are the biggest drains. Use dark mode on an OLED screen.',
                'Avoid heat: no gaming or navigation in the sun while charging.',
                'Task killers and “battery saver” apps do harm: reopening closed apps costs more.'
            ])
        ),
        p.age === 'old'
            ? step(
                  'An old battery',
                  list([
                      isIphone(p)
                          ? 'Settings ➔ Battery ➔ Battery Health. Around 80% or lower is worth replacing.'
                          : 'Sudden shutdowns or very short days usually mean a worn battery.',
                      'A new battery is the cheapest way to make an old phone feel new.'
                  ])
              )
            : '',
        !isIphone(p)
            ? step(
                  'Apps closed too eagerly?',
                  `${note('If alarms or messages arrive late, allow that app in the background. This site documents each maker.')}
                  <div class="links-action-bar">${link('Don’t kill my app', 'https://dontkillmyapp.com/')}</div>`
              )
            : ''
    ].join('');
}

export function renderSpeed(p: Profile): string {
    const android = !isIphone(p);
    return [
        step(
            'Free up space',
            list(
                android
                    ? [
                          'Keep at least 10–15% of storage free; a full phone slows down.',
                          'Settings ➔ Storage (or Files by Google ➔ Clean) finds large files, duplicates and old downloads.',
                          'Back up photos and videos, then use “Free up space” in your photo app.',
                          'Clear the cache of a misbehaving app, not of every app on a schedule.',
                          'In your messaging apps, check storage settings: forwarded videos pile up fast.'
                      ]
                    : [
                          'Settings ➔ General ➔ iPhone Storage: act on the suggestions.',
                          'Photos: turn on Optimise iPhone Storage if you use iCloud Photos.',
                          'Messages ➔ Keep Messages: set one year, and review large attachments.',
                          'Safari ➔ Clear History and Website Data if it has grown large.'
                      ]
            )
        ),
        step(
            'Make it feel faster',
            list(
                [
                    'Restart now and then, especially after updates.',
                    android && 'Halve the animation scales in developer options (section 7).',
                    !android && 'Accessibility ➔ Motion ➔ Reduce Motion shortens animations.',
                    'Remove widgets and live wallpapers you do not use.',
                    p.age === 'old' && 'Use light versions or the website of heavy apps.',
                    p.age === 'old' && 'Still sluggish after all of this? Back up, factory reset and install only what you use.',
                    'Skip RAM cleaners and boosters; the system manages memory better than they do.'
                ].filter((i): i is string => Boolean(i))
            )
        )
    ].join('');
}

export function renderPrivacy(p: Profile): string {
    if (isIphone(p)) {
        return [
            step(
                'Tracking and ads',
                list([
                    'Privacy & Security ➔ Tracking: switch off “Allow Apps to Request to Track”.',
                    'Privacy & Security ➔ Apple Advertising: personalised ads off.',
                    'Privacy & Security ➔ Analytics & Improvements: sharing off.',
                    'Privacy & Security ➔ Location Services: review each app and turn off Precise Location where not needed.'
                ])
            ),
            step(
                'Stronger protection',
                list([
                    'Apple Account ➔ iCloud ➔ <strong>Advanced Data Protection</strong> encrypts most iCloud data end to end. Save the recovery key.',
                    'Privacy & Security ➔ <strong>Safety Check</strong> reviews who can see your data.',
                    'In Safari’s settings, hide your IP address and, under Advanced, turn on Global Privacy Control if offered.'
                ])
            )
        ].join('');
    }
    return [
        step(
            'Ads and permissions',
            list([
                'Settings ➔ Google ➔ Ads (or Privacy ➔ Ads): <strong>delete the advertising ID</strong>.',
                'Security & privacy ➔ Privacy dashboard shows what used location, camera and microphone.',
                'Permission manager: remove what apps do not need, and keep “pause unused apps” on.',
                'Google Account ➔ Data & privacy: turn off activity and location history you do not want.'
            ])
        ),
        step(
            'Block ads and trackers with Private DNS',
            `${note('Network & internet (or Connections ➔ More) ➔ Private DNS ➔ enter a provider’s hostname. Works on Wi-Fi and mobile data.')}
            ${command('Blocks ads and trackers (AdGuard)', 'dns.adguard-dns.com')}
            ${command('Blocks malware (Quad9)', 'dns.quad9.net')}
            ${undo('Set Private DNS back to Automatic if a login page or app stops loading.')}`
        )
    ].join('');
}

export function renderSecurity(p: Profile): string {
    if (isIphone(p)) {
        return step(
            'Lock it down',
            list([
                'Use a six-digit passcode or longer, with Face ID or Touch ID.',
                'Face ID & Passcode ➔ <strong>Stolen Device Protection</strong>: on.',
                'Turn on <strong>Find My iPhone</strong> and two-factor authentication.',
                'Set a SIM PIN so a thief cannot use your number: Mobile Service ➔ SIM PIN.',
                'Targeted by spyware (journalist, activist)? Consider <strong>Lockdown Mode</strong>.',
                'Do not install configuration profiles you did not ask for.'
            ])
        );
    }
    return step(
        'Lock it down',
        list([
            'Use a six-digit PIN or longer, with biometrics.',
            'Security & privacy ➔ <strong>Theft protection</strong>: turn on the detection and remote locks.',
            'Turn on <strong>Find Hub</strong> (Find My Device).',
            'Set a SIM PIN so a thief cannot use your number.',
            'Keep <strong>Play Protect</strong> on, and do not allow browsers or chat apps to install apps.',
            'Turn off 2G under your SIM settings if offered; fake base stations use it.',
            'Check Accessibility and Device admin apps: an unknown one there is a red flag.',
            'At high risk? Turn on <strong>Advanced Protection</strong> under Security & privacy.'
        ])
    );
}

export function renderDeveloper(p: Profile): string {
    if (isIphone(p)) {
        return step(
            'Nothing to unlock',
            note(
                'iOS has a Developer Mode, but it is for testing your own apps and adds no speed or battery options. Leave it off unless you develop.'
            )
        );
    }
    const b = BRANDS[p.brand];
    return [
        step(
            'Turn on developer options',
            list(
                [
                    `Settings ➔ <strong>${b.build}</strong>: tap seven times and enter your PIN.`,
                    `The new <strong>Developer options</strong> menu is ${b.developerMenu}.`
                ],
                'ol'
            ) + warn('Some banking and ID apps refuse to run while developer options or USB debugging are on.')
        ),
        step(
            'Worth changing',
            list([
                '<strong>Window, transition and animator duration scale</strong> ➔ 0.5×. The phone feels noticeably quicker.',
                '<strong>Mobile data always active</strong> ➔ off can save battery, at the cost of slower switching from Wi-Fi.',
                '<strong>Disable absolute volume</strong> fixes Bluetooth headphones that are too quiet or too loud.',
                '<strong>Default USB configuration</strong> ➔ File transfer, if you often copy files.',
                wants(p, 'gaming')
                    ? 'A <strong>peak refresh rate</strong> option, if present, keeps motion smooth but drains the battery.'
                    : 'Leave refresh rate forcing off; it costs battery.'
            ])
        ),
        step(
            'Leave alone',
            list([
                '<strong>Background process limit</strong> and <strong>Don’t keep activities</strong> break multitasking.',
                '<strong>Force 4× MSAA</strong> and <strong>Disable HW overlays</strong> cost power for little or nothing.',
                'Never unlock the bootloader casually: it wipes the phone and can break banking apps and updates.'
            ])
        )
    ].join('');
}

type AppPick = [name: string, why: string, url: string, goals: Goal[]];

const ANDROID_APPS: AppPick[] = [
    ['Bitwarden', 'Password manager', 'https://bitwarden.com/download/', []],
    ['Aegis', 'Offline two-factor codes with backups', 'https://getaegis.app/', ['security']],
    ['Signal', 'Private messaging', 'https://signal.org/download/', ['privacy']],
    ['Firefox', 'Browser that supports uBlock Origin', 'https://www.mozilla.org/firefox/browsers/mobile/', ['privacy']],
    ['Organic Maps', 'Offline maps without tracking', 'https://organicmaps.app/', ['privacy', 'battery']],
    ['SD Maid SE', 'Careful storage clean-up', 'https://github.com/d4rken-org/sdmaid-se', ['storage']],
    ['Immich', 'Self-hosted photo backup', 'https://immich.app/', ['storage', 'privacy']],
    ['LocalSend', 'Send files to a computer over Wi-Fi', 'https://localsend.org/', ['storage']],
    ['Shizuku + Canta', 'Remove bloat from the phone itself', 'https://github.com/samolego/Canta', ['speed']],
    ['Obtainium', 'Install and update apps from their source', 'https://github.com/ImranR98/Obtainium', []],
    ['F-Droid', 'Store with open-source apps only', 'https://f-droid.org/', ['privacy']],
    ['Open Camera', 'Manual camera controls', 'https://opencamera.org.uk/', ['camera']],
    ['Snapseed', 'Photo editing', 'https://play.google.com/store/apps/details?id=com.niksoftware.snapseed', ['camera']],
    ['VLC', 'Plays any video or audio file', 'https://www.videolan.org/vlc/', []]
];

const IPHONE_APPS: AppPick[] = [
    ['Bitwarden', 'Password manager (Apple Passwords also works well)', 'https://bitwarden.com/download/', []],
    ['Ente Auth', 'Two-factor codes with encrypted sync', 'https://ente.io/auth/', ['security']],
    ['Signal', 'Private messaging', 'https://signal.org/download/', ['privacy']],
    ['uBlock Origin Lite', 'Ad blocking in Safari', 'https://apps.apple.com/app/ublock-origin-lite/id6745342698', ['privacy', 'battery']],
    ['Organic Maps', 'Offline maps without tracking', 'https://organicmaps.app/', ['privacy', 'battery']],
    ['Immich', 'Self-hosted photo backup', 'https://immich.app/', ['storage', 'privacy']],
    ['LocalSend', 'Send files to a computer over Wi-Fi', 'https://localsend.org/', ['storage']],
    ['Halide', 'Manual camera (paid)', 'https://halide.cam/', ['camera']],
    ['VLC', 'Plays any video or audio file', 'https://www.videolan.org/vlc/', []]
];

export function renderApps(p: Profile): string {
    const apps = isIphone(p) ? IPHONE_APPS : ANDROID_APPS;
    // Everyday picks plus those matching the goals; with no goals, everything
    const shown = apps.filter(([, , , goals]) => !p.goals.length || !goals.length || goals.some(g => wants(p, g)));
    return [
        step(
            'Picked for you',
            shown
                .map(
                    ([name, why, url]) =>
                        `<div class="wo-download"><span><strong>${name}</strong><small>${why}</small></span><div class="links-action-bar">${link('Get', url)}</div></div>`
                )
                .join('')
        ),
        step(
            'Installing safely',
            list([
                'Prefer the official store. A copy of a paid app from a random site is the usual way malware gets in.',
                !isIphone(p) &&
                    'Android is adding developer verification: since September 2026 in Brazil, Indonesia, Singapore and Thailand, and elsewhere from 2027. Apps from unverified developers then need an “advanced flow” with a waiting period, or ADB.',
                'Delete apps you have not opened in months; each one is another thing collecting data.'
            ].filter((i): i is string => Boolean(i)))
        )
    ].join('');
}

export function renderExtras(p: Profile): string {
    const iphone = isIphone(p);
    const steps = [step(`Only on ${BRANDS[p.brand].name}`, list(BRANDS[p.brand].tips))];

    if (wants(p, 'focus')) {
        steps.push(
            step(
                'Fewer distractions',
                list([
                    iphone ? 'Set up Focus modes for work and sleep.' : 'Use Modes / Do Not Disturb and a bedtime schedule.',
                    iphone ? 'Screen Time: set app limits and downtime.' : 'Digital Wellbeing: set app timers.',
                    'Turn off every notification that is not from a person or something you act on.',
                    'Keep social apps off the first home screen, or use them in the browser.',
                    'Greyscale at night makes the screen much less tempting.'
                ])
            )
        );
    }
    if (wants(p, 'camera')) {
        steps.push(
            step(
                'Better photos',
                list([
                    'Wipe the lens first. It fixes more than any setting.',
                    'Turn on grid lines, and tap to focus and set exposure.',
                    'Use the highest-resolution or RAW mode only when you will edit; the files are large.',
                    'Prefer the built-in lenses (0.5×, 1×, 2× and so on) over pinch zoom.',
                    'In low light, hold still and use night mode.'
                ])
            )
        );
    }
    if (wants(p, 'gaming')) {
        steps.push(
            step(
                'Gaming',
                list([
                    iphone ? 'Game Mode starts by itself and reduces background activity.' : 'Use your maker’s game mode to block calls and pop-ups.',
                    'Heat throttles performance: remove a thick case and avoid charging while playing.',
                    'Lower in-game resolution before frame rate.',
                    'A phone cooler or controller helps more than any “game booster” app.'
                ])
            )
        );
    }
    steps.push(
        step(
            'Selling or giving it away',
            list(
                iphone
                    ? [
                          'Back up, then Settings ➔ General ➔ Transfer or Reset ➔ Erase All Content and Settings.',
                          'Sign out of your Apple Account so Activation Lock is removed.',
                          'Unpair watches and remove the SIM or eSIM.'
                      ]
                    : [
                          'Back up, then remove your Google and maker accounts so factory reset protection does not lock the next owner out.',
                          'Factory reset from Settings, and remove the SIM, memory card or eSIM.'
                      ]
            )
        )
    );
    return steps.join('');
}
