// The picker and one renderer per section of the view.
import { command, link, list, note, step, undo, warn } from '../windowsOptimization/ui';
import { type Goal, type Profile, AGES, BRANDS, COMMON_BLOAT, GOALS, LEVELS } from './data';
import { LOGO_PATHS } from './logos';
import { type Model, type Trait, MODELS } from './models';

const isIphone = (p: Profile): boolean => p.brand === 'iphone';
const wants = (p: Profile, goal: Goal): boolean => p.goals.includes(goal);
const modelOf = (p: Profile): Model | undefined => MODELS[p.brand].find(m => m.id === p.model);
const has = (p: Profile, trait: Trait): boolean => modelOf(p)?.traits.includes(trait) ?? false;
/** The model answers this when it is known, otherwise the user does. */
const isOld = (p: Profile): boolean => (modelOf(p) ? has(p, 'old') : p.age === 'old');
/** HarmonyOS 5+ runs neither Android nor iPhone apps. */
const isHarmony = (p: Profile): boolean => has(p, 'harmony');
const hasGoogle = (p: Profile): boolean => !isIphone(p) && !isHarmony(p) && !has(p, 'noGoogle');
/** Stuck on a software version without the newest Android protections. */
const isDated = (p: Profile): boolean => has(p, 'legacy') || has(p, 'android14');

const unavailable = (why: string): string => warn(`<strong>This phone can’t access this.</strong> ${why}`, 'info');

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

const COLUMNS = 5;

/** Brands stacked in columns, so an opened list only pushes down the ones under it. */
export function renderBrands(): string {
    const cells = Object.entries(BRANDS).map(([id, b], i) => {
        const models = [...MODELS[id as keyof typeof MODELS], { id: '', name: 'Not sure / not listed' }];
        // `--i` restores reading order where the columns are dissolved on narrow screens
        return `<div class="po-cell" data-cell="${id}" style="--i: ${String(i)}">
            <button type="button" class="po-head" data-pick="brand:${id}" aria-expanded="false">
                <span class="po-brand">${logo(b.logo)}${b.name}</span>
                <span class="po-chosen"></span>
            </button>
            <div class="po-drop"><div class="po-clip"><div class="po-models">${models
                .map(m => `<button type="button" class="po-model" data-pick="model:${m.id}">${m.name}</button>`)
                .join('')}</div></div></div>
        </div>`;
    });
    const columns = Array.from({ length: COLUMNS }, (_, column) =>
        cells.filter((_cell, i) => i % COLUMNS === column).join('')
    );
    return `<span class="wo-step-title">Which phone do you have?</span>
        <div class="po-columns">${columns.map(c => `<div class="po-column">${c}</div>`).join('')}</div>`;
}

/** Marks the chosen make and model, and which list is open. */
export function syncBrands(root: HTMLElement, p: Profile, open: Profile['brand'] | null): void {
    root.querySelectorAll<HTMLElement>('[data-cell]').forEach(cell => {
        const id = cell.dataset['cell'];
        const active = id === p.brand;
        cell.classList.toggle('is-active', active);
        cell.classList.toggle('is-open', id === open);
        cell.querySelector('.po-head')?.setAttribute('aria-expanded', String(id === open));
        const chosen = cell.querySelector('.po-chosen');
        if (chosen) chosen.textContent = active ? (modelOf(p)?.name ?? '') : '';
        cell.querySelectorAll<HTMLElement>('.po-model').forEach(btn => {
            btn.setAttribute('aria-pressed', String(active && btn.dataset['pick'] === `model:${p.model}`));
        });
    });
}

export function renderPicker(p: Profile): string {
    const b = BRANDS[p.brand];
    const m = modelOf(p);
    return `
        ${question('What matters most? Pick any.', 'goal', GOALS, id => p.goals.includes(id as Goal))}
        ${isIphone(p) || isHarmony(p) ? '' : question('How far will you go?', 'level', LEVELS, id => p.level === id)}
        ${m ? '' : question('How old is it?', 'age', AGES, id => p.age === id)}
        ${note(`<strong>${b.name}</strong> (${b.software}): ${b.about}`)}
        ${m ? '' : note('Pick your model above: some steps and warnings only show once it is known.')}
        ${m?.support ? warn(`<strong>${m.name}:</strong> ${m.support.text}`, m.support.ended ? 'danger' : 'info') : ''}
        ${isHarmony(p) ? warn('This model is treated as running HarmonyOS 5 or newer, which does not run Android apps. If yours still does, pick another Huawei model.', 'danger') : ''}
        ${has(p, 'noGoogle') ? warn('This model has no Google services, so Google settings and the Play Store are left out.', 'info') : ''}`;
}

export function renderPrepare(p: Profile): string {
    let backup = [
        hasGoogle(p)
            ? 'Settings ➔ Google ➔ Backup: back up now. Use your maker’s backup tool too if it has one.'
            : 'Back up with HUAWEI Cloud or Phone Clone, or copy to a computer.',
        'Copy photos and downloads to a computer or cloud storage.',
        'Move 2FA codes safely: export from your authenticator and save recovery codes.'
    ];
    let update = hasGoogle(p)
        ? 'Install the system update (Settings ➔ Software update or System) and the Google Play system update (Security & privacy).'
        : 'Settings ➔ System & updates ➔ Software update.';
    if (isIphone(p)) {
        backup = [
            'Settings ➔ your name ➔ iCloud ➔ iCloud Backup ➔ Back Up Now, or back up to a computer.',
            'Check that photos are really synced or copied somewhere else.',
            'Make sure you know your Apple Account password and have a second trusted number.'
        ];
        update = 'Settings ➔ General ➔ Software Update. Turn automatic updates on.';
    }

    return [
        step('Back up first', list(backup)),
        step(
            'Update',
            list([
                update,
                'Update all apps in the app store.',
                'No security updates any more? Treat banking and passwords on that phone with care, and plan a replacement.',
                'Restart after updating. Give it a day before judging battery life, as it re-indexes in the background.'
            ])
        )
    ].join('');
}

function removal(p: Profile): string {
    const b = BRANDS[p.brand];
    const samsung = p.brand === 'samsung';
    const packages = [...b.bloat, ...COMMON_BLOAT].filter(
        ([pkg]) =>
            (hasGoogle(p) || !pkg.startsWith('com.google.')) &&
            // Someone who games wants the game launcher and game mode
            !(wants(p, 'gaming') && pkg.includes('.game'))
    );
    const rows = packages
        .map(
            ([pkg, what, without]) =>
                `<div>${command(what, `adb shell pm uninstall --user 0 ${pkg}`)}
                ${note(`${without} <button type="button" class="btn-text-link copy-btn-trigger" data-copy="adb shell cmd package install-existing ${pkg}">Copy restore command</button>`)}</div>`
        )
        .join('');

    return [
        step(
            'Before you plug it in',
            `${warn('<strong>USB debugging lets a computer control your phone.</strong> Use only a computer you own and trust, never a work, school or public one.', 'danger')}
            ${list([
                'Back up first (section 1). A wrong removal can need a factory reset.',
                'Download platform-tools only from Google’s page below. Avoid “one-click debloat” or driver downloads from other sites.',
                'Run only commands you understand. Never paste one from a stranger, a video comment or a message.',
                'A phone managed by your work or school: leave it alone.',
                samsung &&
                    !has(p, 'legacy') &&
                    'Auto Blocker may block USB commands: turn it off under Security and privacy, and <strong>on again when you are done</strong>.',
                samsung && 'On Windows, if the phone does not show up, install Samsung’s official USB driver.'
            ])}`
        ),
        step(
            'Set up ADB on a computer',
            `${list(
                [
                    'Download Google’s <strong>platform-tools</strong> and unzip it.',
                    'On the phone, turn on developer options (see section 7), then <strong>USB debugging</strong>.',
                    'Connect by USB, open a terminal in the unzipped folder and run the command below.',
                    'Accept the prompt on the phone. Tick “always allow” only on your own computer.'
                ],
                'ol'
            )}
            ${command('Terminal on your computer', 'adb devices')}
            ${note('On Windows PowerShell or macOS, type <code>./adb</code> instead of <code>adb</code> unless it is on your PATH.')}
            <div class="links-action-bar">${link('platform-tools', 'https://developer.android.com/tools/releases/platform-tools')}${link('Universal Android Debloater', 'https://github.com/Universal-Debloater-Alliance/universal-android-debloater-next-generation')}</div>`
        ),
        step(
            'Remove preinstalled apps',
            `${warn('Remove only what you recognise, a few at a time, and restart in between. This hides the app for your user; a factory reset or the restore command brings it back.')}
            ${warn('Never remove the launcher, phone, messages, keyboard, Settings, System UI or a “services” package you cannot identify. The phone may not start properly.', 'danger')}
            ${b.bloat.length ? '' : note(`We list nothing from ${b.name} itself as safe to remove; these are other companies’ apps that are sometimes preinstalled.`)}
            ${note('Copy one command at a time. A “not installed” answer just means your model does not have it.')}
            ${rows}
            ${note('See every package on your phone with <code>adb shell pm list packages</code>. Never remove something because its name merely looks unimportant.')}
            ${undo('When done, turn USB debugging off and tap “Revoke USB debugging authorisations” in developer options.')}`
        )
    ].join('');
}

export function renderBloat(p: Profile): string {
    if (isIphone(p)) {
        return [
            step(
                'Tidy the apps',
                list([
                    'Delete Apple apps you do not use: hold the icon ➔ Remove App ➔ Delete App.',
                    'Settings ➔ General ➔ iPhone Storage shows what to delete, and can offload unused apps.',
                    'Move rarely used apps to the App Library and keep one or two home screens.',
                    `Settings ➔ ${has(p, 'ios16') ? 'the app' : 'Apps ➔ the app'}: switch off Background App Refresh, location and notifications you do not need.`
                ])
            ),
            step('Removing system apps', unavailable('iPhone does not allow removing system apps with a computer.'))
        ].join('');
    }
    if (isHarmony(p)) {
        return step(
            'Remove preinstalled apps',
            `${list(['Uninstall what the home screen allows, and hide or ignore the rest.'])}
            ${unavailable('ADB removal is for Android, which this phone does not run.')}`
        );
    }
    const settings = step(
        'Without a computer',
        list([
            'Settings ➔ Apps: <strong>Uninstall</strong> what you can, and <strong>Disable</strong> what you cannot.',
            'Hold a promoted app’s notification and switch that category off.',
            `In ${hasGoogle(p) ? 'the Play Store' : 'AppGallery'}, turn off auto-updates for apps you keep only because you cannot remove them.`,
            'Check app drawer and folder settings for “suggested” or “recommended” apps.'
        ])
    );
    if (p.level === 'computer') return settings + removal(p);
    return (
        settings +
        step(
            'Remove more',
            note('Choose <strong>I can use a computer</strong> at the top to get reversible removal commands for your phone.')
        )
    );
}

/** Where this phone limits charging, or that it cannot. */
function chargingAdvice(p: Profile): string {
    const known = Boolean(modelOf(p));
    if (isIphone(p)) {
        if (!known) return 'iPhone 15 and newer can limit charging: Settings ➔ Battery ➔ Charging.';
        return has(p, 'chargeLimit')
            ? 'Settings ➔ Battery ➔ Charging: set a <strong>charge limit</strong> of 80–90% to slow wear.'
            : 'Settings ➔ Battery ➔ Battery Health & Charging: keep Optimised Battery Charging on. This iPhone has no charge limit.';
    }
    const path = BRANDS[p.brand].charging;
    if (p.brand === 'pixel' && known) {
        return has(p, 'chargeLimit')
            ? `${path}: limit charging to 80% to slow wear.`
            : 'Keep Adaptive Charging on. This Pixel has no 80% limit.';
    }
    return `${path}: if your phone offers a limit around 80–90%, it slows wear.`;
}

export function renderBattery(p: Profile): string {
    const general = isIphone(p)
        ? [
              'Settings ➔ Battery shows which apps use the most.',
              'Use Low Power Mode when it matters.',
              has(p, 'ai') && 'Settings ➔ Battery: Adaptive Power, if offered, stretches a day automatically.',
              'Set Location Services to “While Using” and turn off Background App Refresh for heavy apps.'
          ]
        : [
              'Settings ➔ Battery shows which apps use the most. Restrict only those you can live without in the background.',
              `Background limits on your phone: <strong>${BRANDS[p.brand].background}</strong>.`,
              hasGoogle(p) && 'Keep Adaptive Battery on.',
              'Check which apps have “Allow all the time” location access.'
          ];

    const health = isIphone(p)
        ? 'Settings ➔ Battery ➔ Battery Health. Around 80% or lower is worth replacing.'
        : 'Sudden shutdowns or very short days usually mean a worn battery.';

    return [
        step(
            'The settings that matter',
            list([
                ...general,
                chargingAdvice(p),
                has(p, 'lcd') && 'This screen is LCD: dark mode does not save power here, lower brightness does.',
                has(p, 'alwaysOn') && 'Always-On Display uses some power; switch it off in the display settings if you do not use it.',
                has(p, 'fold') && 'The large inner screen drains fastest: use the outer screen for quick checks.',
                has(p, 'flip') && 'Do quick things on the cover screen instead of opening the phone.',
                has(p, 'glyph') && 'Glyph lights cost a little power; set a bedtime schedule or lower their brightness.',
                'Screen brightness, refresh rate and timeout are big drains. Dark mode helps on OLED screens.',
                'Avoid heat: no gaming or navigation in the sun while charging.',
                'Task killers and “battery saver” apps do harm: reopening closed apps costs more.'
            ])
        ),
        isOld(p) ? step('An old battery', list([health, 'A new battery is the cheapest way to make an old phone feel new.'])) : '',
        isIphone(p) || isHarmony(p)
            ? ''
            : step(
                  'Apps closed too eagerly?',
                  `${note('If alarms or messages arrive late, allow that app in the background. This site documents each maker.')}
                  <div class="links-action-bar">${link('Don’t kill my app', 'https://dontkillmyapp.com/')}</div>`
              )
    ].join('');
}

export function renderSpeed(p: Profile): string {
    const space = isIphone(p)
        ? [
              'Settings ➔ General ➔ iPhone Storage: act on the suggestions.',
              'Photos: turn on Optimise iPhone Storage if you use iCloud Photos.',
              'Messages ➔ Keep Messages: set one year, and review large attachments.',
              'Safari ➔ Clear History and Website Data if it has grown large.'
          ]
        : [
              'Keep at least 10–15% of storage free; a full phone slows down.',
              hasGoogle(p)
                  ? 'Settings ➔ Storage (or Files by Google ➔ Clean) finds large files, duplicates and old downloads.'
                  : 'Settings ➔ Storage finds large files and old downloads.',
              p.brand === 'samsung' && 'Settings ➔ Device care can clear space and check the phone in one place.',
              'Back up photos and videos, then remove the copies on the phone.',
              'Clear the cache of a misbehaving app, not of every app on a schedule.',
              'In your messaging apps, check storage settings: forwarded videos pile up fast.'
          ];

    let motion: string | false = 'Halve the animation scales in developer options (section 7).';
    if (isIphone(p)) motion = 'Accessibility ➔ Motion ➔ Reduce Motion shortens animations.';
    else if (isHarmony(p)) motion = false;

    return [
        step('Free up space', list(space)),
        step(
            'Make it feel faster',
            list([
                'Restart now and then, especially after updates.',
                motion,
                'Remove widgets and live wallpapers you do not use.',
                isOld(p) && 'Use light versions or the website of heavy apps.',
                has(p, 'budget') && 'Memory extension (RAM Plus, virtual RAM) uses storage as memory; try it off if the phone stutters.',
                has(p, 'budget') && 'Keep few apps installed and check for promoted apps after updates.',
                isOld(p) && 'Still sluggish after all of this? Back up, factory reset and install only what you use.',
                'Skip RAM cleaners and boosters; the system manages memory better than they do.'
            ])
        )
    ].join('');
}

function dnsStep(p: Profile): string {
    if (isHarmony(p)) {
        return step(
            'Block ads and trackers with DNS',
            note('We know of no system-wide Private DNS setting on this version. Search Settings for “DNS”, or set it on your router to cover your whole home network.')
        );
    }
    if (isIphone(p)) {
        return step(
            'Block ads and trackers with encrypted DNS',
            `${note('iPhone has no Private DNS menu, but a DNS profile does the same on Wi-Fi and mobile data. Download it in Safari, then install it under Settings ➔ General ➔ VPN & Device Management.')}
            <div class="links-action-bar">${link('AdGuard DNS (ads and trackers)', 'https://adguard-dns.io/en/public-dns.html')}${link('Quad9 (malware)', 'https://docs.quad9.net/Setup_Guides/iOS/iOS_14_and_later_%28Encrypted%29/')}</div>
            ${warn('A profile changes how your phone connects. Take it only from the provider’s own site and check the name before installing. A VPN app overrides it.')}
            ${undo('Settings ➔ General ➔ VPN & Device Management ➔ the profile ➔ Remove.')}`
        );
    }
    return step(
        'Block ads and trackers with Private DNS',
        `${note(`${BRANDS[p.brand].dns} ➔ enter a provider’s hostname. Works on Wi-Fi and mobile data. Not there? Search Settings for “Private DNS”.`)}
        ${command('Blocks ads and trackers (AdGuard)', 'dns.adguard-dns.com')}
        ${command('Blocks malware (Quad9)', 'dns.quad9.net')}
        ${undo('Set Private DNS back to Automatic if a login page or app stops loading.')}`
    );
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
                    !has(p, 'ios16') && 'Apple Account ➔ iCloud ➔ <strong>Advanced Data Protection</strong> encrypts most iCloud data end to end. Save the recovery key.',
                    'Privacy & Security ➔ <strong>Safety Check</strong> reviews who can see your data.',
                    'In Safari’s settings, hide your IP address and, under Advanced, turn on Global Privacy Control if offered.'
                ]) + (has(p, 'ios16') ? unavailable('Advanced Data Protection needs a newer iOS than this iPhone can run.') : '')
            ),
            dnsStep(p)
        ].join('');
    }
    return [
        step(
            'Ads and permissions',
            list([
                hasGoogle(p)
                    ? 'Settings ➔ Google ➔ Ads (or Privacy ➔ Ads): <strong>delete the advertising ID</strong>.'
                    : 'Settings ➔ Privacy ➔ Ads: turn off personalised ads.',
                'Privacy dashboard (if your version has it) shows what used location, camera and microphone.',
                'Permission manager: remove what apps do not need.',
                hasGoogle(p) && 'Google Account ➔ Data & privacy: turn off activity and location history you do not want.',
                p.brand === 'xiaomi' && 'Switch off personalised ad recommendations and the <strong>msa</strong> service (see section 9).'
            ])
        ),
        dnsStep(p)
    ].join('');
}

function iphoneSecurity(p: Profile): string {
    let unlock = 'Face ID or Touch ID';
    if (has(p, 'homeButton') || has(p, 'sideTouchId')) unlock = 'Touch ID';
    else if (modelOf(p)) unlock = 'Face ID';
    const dated = has(p, 'ios16');
    return step(
        'Lock it down',
        list([
            `Use a six-digit passcode or longer, with ${unlock}.`,
            !dated && 'In the passcode settings, turn on <strong>Stolen Device Protection</strong>.',
            'Turn on <strong>Find My iPhone</strong> and two-factor authentication.',
            'Set a SIM PIN so a thief cannot use your number: Mobile Service ➔ SIM PIN.',
            !dated && 'Targeted by spyware (journalist, activist)? Consider <strong>Lockdown Mode</strong>.',
            'Do not install configuration profiles you did not ask for.'
        ]) + (dated ? unavailable('Stolen Device Protection needs a newer iOS than this iPhone can run.') : '')
    );
}

function androidSecurity(p: Profile): string {
    const google = hasGoogle(p);
    const blocker = p.brand === 'samsung' && !has(p, 'legacy');
    return step(
        'Lock it down',
        list([
            'Use a six-digit PIN or longer, with biometrics.',
            google && 'Search Settings for <strong>Theft protection</strong> and turn on the detection and remote locks.',
            google ? 'Turn on <strong>Find Hub</strong> (Find My Device).' : 'Turn on <strong>Find Device</strong> in your HUAWEI ID settings.',
            blocker && '<strong>Auto Blocker</strong> (Security and privacy) blocks risky installs and USB commands: keep it on.',
            blocker && '<strong>Maintenance mode</strong> hides your data before a repair.',
            p.brand === 'pixel' && !has(p, 'android14') && '<strong>Private space</strong> (Security & privacy) hides apps behind a separate lock.',
            'Set a SIM PIN so a thief cannot use your number.',
            google
                ? 'Keep <strong>Play Protect</strong> on, and do not allow browsers or chat apps to install apps.'
                : 'Do not allow browsers or chat apps to install apps; skip unofficial Google installers.',
            'Turn off 2G under your SIM settings if offered; fake base stations use it.',
            'Check Accessibility and Device admin apps: an unknown one there is a red flag.',
            google && !isDated(p) && 'At high risk, and on Android 16 or newer? Turn on <strong>Advanced Protection</strong>.'
        ]) + (isDated(p) ? unavailable('Advanced Protection needs Android 16, which this model does not get.') : '')
    );
}

export function renderSecurity(p: Profile): string {
    const ended = modelOf(p)?.support?.ended
        ? warn('This phone no longer gets regular security updates. These settings help, but cannot fix unpatched flaws: avoid banking on it and plan a replacement.', 'danger')
        : '';
    if (isIphone(p)) return ended + iphoneSecurity(p);
    if (!isHarmony(p)) return ended + androidSecurity(p);
    return (
        ended +
        step(
            'Lock it down',
            list([
                'Use a six-digit PIN or longer, with biometrics.',
                'Turn on <strong>Find Device</strong> in your HUAWEI ID settings.',
                'Set a SIM PIN so a thief cannot use your number.',
                'Install apps from AppGallery only.'
            ])
        )
    );
}

export function renderDeveloper(p: Profile): string {
    if (isIphone(p)) {
        return step(
            'Developer options',
            `${unavailable('iPhone has no developer options for speed or battery.')}
            ${note('The Developer Mode switch is only for testing your own apps. Leave it off.')}`
        );
    }
    if (isHarmony(p)) {
        return step('Developer options', unavailable('The Android developer switches in this guide do not exist on HarmonyOS 5 and newer.'));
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
            ) + warn('Change only what you know. Some banking and ID apps refuse to run while developer options or USB debugging are on.')
        ),
        step(
            'Worth changing',
            list([
                '<strong>Window, transition and animator duration scale</strong> ➔ 0.5×. The phone feels noticeably quicker.',
                '<strong>Mobile data always active</strong> ➔ off can save battery, at the cost of slower switching from Wi-Fi.',
                '<strong>Disable absolute volume</strong> fixes Bluetooth headphones that are too quiet or too loud.',
                '<strong>Default USB configuration</strong> ➔ leave on charging only unless you often copy files.',
                wants(p, 'gaming') && !has(p, 'budget')
                    ? 'A <strong>peak refresh rate</strong> option, if present, keeps motion smooth but drains the battery.'
                    : 'Leave refresh rate forcing off; it costs battery.'
            ])
        ),
        step(
            'Leave alone',
            list([
                '<strong>Background process limit</strong> and <strong>Don’t keep activities</strong> break multitasking.',
                '<strong>Force 4× MSAA</strong> and <strong>Disable HW overlays</strong> cost power for little or nothing.',
                '<strong>OEM unlocking</strong> and the bootloader: unlocking wipes the phone and can break banking apps and updates.'
            ])
        )
    ].join('');
}

interface AppPick {
    name: string;
    why: string;
    url: string;
    /** Shown for these goals; always shown without any. */
    goals?: Goal[];
    /** Whether this phone can use it. */
    fits?: (p: Profile) => boolean;
}

const SHARED_APPS: AppPick[] = [
    { name: 'Signal', why: 'Private messaging', url: 'https://signal.org/download/', goals: ['privacy'] },
    { name: 'Organic Maps', why: 'Offline maps without tracking', url: 'https://organicmaps.app/', goals: ['privacy', 'battery'] },
    { name: 'Immich', why: 'Self-hosted photo backup (needs your own server)', url: 'https://immich.app/', goals: ['storage', 'privacy'] },
    { name: 'LocalSend', why: 'Send files to a computer over Wi-Fi', url: 'https://localsend.org/', goals: ['storage'] },
    {
        name: 'Blackmagic Camera',
        why: 'Free manual video camera, on supported phones',
        url: 'https://www.blackmagicdesign.com/products/blackmagiccamera',
        goals: ['camera'],
        fits: p => !isOld(p) && !has(p, 'budget') && !has(p, 'noGoogle')
    },
    { name: 'one sec', why: 'Adds a pause before distracting apps', url: 'https://one-sec.app/', goals: ['focus'] },
    { name: 'VLC', why: 'Plays any video or audio file', url: 'https://www.videolan.org/vlc/' }
];

const ANDROID_APPS: AppPick[] = [
    { name: 'Bitwarden', why: 'Password manager', url: 'https://bitwarden.com/download/' },
    { name: 'Aegis', why: 'Offline two-factor codes with backups', url: 'https://getaegis.app/', goals: ['security'] },
    { name: 'Firefox', why: 'Browser that supports uBlock Origin', url: 'https://www.mozilla.org/firefox/browsers/mobile/', goals: ['privacy', 'battery'] },
    { name: 'SD Maid SE', why: 'Careful storage clean-up', url: 'https://github.com/d4rken-org/sdmaid-se', goals: ['storage'] },
    { name: 'Shizuku + Canta', why: 'Remove bloat from the phone itself', url: 'https://github.com/samolego/Canta', goals: ['speed'] },
    { name: 'Obtainium', why: 'Install and update apps from their source', url: 'https://github.com/ImranR98/Obtainium' },
    { name: 'F-Droid', why: 'Store with open-source apps only', url: 'https://f-droid.org/', goals: ['privacy'] },
    { name: 'Olauncher', why: 'Minimal text-only home screen', url: 'https://github.com/tanujnotes/Olauncher', goals: ['focus'] },
    { name: 'Open Camera', why: 'Manual camera controls', url: 'https://opencamera.org.uk/', goals: ['camera'] },
    {
        name: 'Snapseed',
        why: 'Photo editing',
        url: 'https://play.google.com/store/apps/details?id=com.niksoftware.snapseed',
        goals: ['camera'],
        fits: hasGoogle
    },
    {
        name: 'Good Lock',
        why: 'Samsung’s own customisation add-ons',
        url: 'https://galaxystore.samsung.com/detail/com.samsung.android.goodlock',
        fits: p => p.brand === 'samsung' && !has(p, 'budget')
    }
];

const IPHONE_APPS: AppPick[] = [
    { name: 'Bitwarden', why: 'Password manager (Apple Passwords also works well)', url: 'https://bitwarden.com/download/' },
    { name: 'Ente Auth', why: 'Two-factor codes with encrypted sync', url: 'https://ente.io/auth/', goals: ['security'] },
    {
        name: 'uBlock Origin Lite',
        why: 'Ad blocking in Safari',
        url: 'https://apps.apple.com/app/ublock-origin-lite/id6745342698',
        goals: ['privacy', 'battery'],
        fits: p => !has(p, 'ios16')
    },
    { name: 'Snapseed', why: 'Photo editing', url: 'https://apps.apple.com/app/snapseed/id439438619', goals: ['camera'] },
    { name: 'Halide', why: 'Manual camera (paid)', url: 'https://halide.cam/', goals: ['camera'] }
];

export function renderApps(p: Profile): string {
    if (isHarmony(p)) {
        return step(
            'Apps for this phone',
            `${unavailable('Android and iPhone apps do not run here, so our usual picks do not apply.')}
            ${note('Use AppGallery. Pick a password manager and an authenticator from developers you trust.')}`
        );
    }
    // Everyday picks plus those matching the goals; with no goals, everything
    const shown = [...(isIphone(p) ? IPHONE_APPS : ANDROID_APPS), ...SHARED_APPS].filter(
        a => (a.fits?.(p) ?? true) && (!p.goals.length || !a.goals || a.goals.some(g => wants(p, g)))
    );
    const rows = shown
        .map(
            a =>
                `<div class="wo-download"><span><strong>${a.name}</strong><small>${a.why}</small></span><div class="links-action-bar">${link('Get', a.url)}</div></div>`
        )
        .join('');
    return [
        step(
            'Picked for your phone',
            (has(p, 'ios16') ? warn('This iPhone cannot get new iOS versions, so the newest release of some apps will not install.', 'info') : '') +
                (has(p, 'noGoogle') ? warn('Without Google services, get these from the developer’s own download. Some may lack notifications.', 'info') : '') +
                rows
        ),
        step(
            'Installing safely',
            list([
                'Prefer the official store. A copy of a paid app from a random site is the usual way malware gets in.',
                !isIphone(p) && 'Installing a downloaded file? Check it comes from the developer’s own page, and switch the permission off again.',
                hasGoogle(p) &&
                    'Android is adding developer verification: since September 2026 in Brazil, Indonesia, Singapore and Thailand, and elsewhere from 2027. Apps from unverified developers then need an “advanced flow” with a waiting period, or ADB.',
                'Delete apps you have not opened in months; each one is another thing collecting data.'
            ])
        )
    ].join('');
}

/** Advice that only applies to what this model has. */
function modelTips(p: Profile): string[] {
    let ai = 'Review the AI assistant’s settings: what it may read, keep and learn from, and switch off what you do not use.';
    if (isIphone(p)) ai = 'Settings ➔ Apple Intelligence & Siri: switch off the features you do not use.';
    else if (p.brand === 'samsung') ai = 'Galaxy AI settings can limit processing to the phone only; check which features send data online.';

    const tips: Array<[Trait, string]> = [
        ['fold', 'Choose which apps open in full screen on the inner display, and use split screen.'],
        ['fold', 'Keep grit away from the hinge and screen, and leave the factory inner screen protector in place.'],
        ['flip', 'Set up cover screen widgets and quick replies; check which apps may run there.'],
        ['spen', 'S Pen settings are under Advanced features ➔ S Pen: screen-off memo, shortcut menu and more.'],
        ['ai', ai],
        ['actionButton', 'Set the <strong>Action button</strong>: Settings ➔ Action Button.'],
        ['cameraControl', 'Adjust or disable <strong>Camera Control</strong> under Settings ➔ Camera if you press it by accident.'],
        ['sideTouchId', 'Touch ID is in the side button: add fingers from both hands, as you will hold it open and closed.'],
        ['homeButton', 'Add two fingers per hand to Touch ID, and use Reachability by double-touching the Home button.'],
        ['essentialKey', 'The <strong>Essential Key</strong> saves screenshots and voice notes to Essential Space; review what it keeps.'],
        ['glyph', 'Glyph settings can show timers, ride progress and chosen contacts without waking the screen.'],
        ['gaming', 'Use the built-in game mode’s per-game performance profiles, and bypass charging if offered, to reduce heat.'],
        ['harmony', 'Get apps from AppGallery; Google services and APK files do not work.']
    ];
    return tips.filter(([trait]) => has(p, trait)).map(([, text]) => text);
}

function focusStep(p: Profile): string {
    let focus = ['Use Modes / Do Not Disturb and a bedtime schedule.', 'Digital Wellbeing: set app timers.'];
    if (isIphone(p)) focus = ['Set up Focus modes for work and sleep.', 'Screen Time: set app limits and downtime.'];
    else if (!hasGoogle(p)) focus = ['Use Do Not Disturb and a bedtime schedule.', 'Digital Balance: set app limits.'];
    return step(
        'Fewer distractions',
        list([
            ...focus,
            'Turn off every notification that is not from a person or something you act on.',
            'Keep social apps off the first home screen, or use them in the browser.',
            'Greyscale at night makes the screen much less tempting.'
        ])
    );
}

function cameraStep(p: Profile): string {
    const noNight = has(p, 'noNight');
    return step(
        'Better photos',
        list([
            'Wipe the lens first. It fixes more than any setting.',
            'Turn on grid lines, and tap to focus and set exposure.',
            'Use the highest-resolution or RAW mode only when you will edit; the files are large.',
            'If your phone has several lenses, use their zoom buttons instead of pinch zoom.',
            noNight ? 'In low light, rest the phone on something and add light.' : 'In low light, hold still and use night mode if offered.'
        ]) + (noNight ? unavailable('This iPhone has no Night mode.') : '')
    );
}

function gamingStep(p: Profile): string {
    const noGameMode = has(p, 'ios16');
    const mode = isIphone(p)
        ? 'Game Mode starts by itself and reduces background activity.'
        : 'Use your maker’s game mode to block calls and pop-ups.';
    return step(
        'Gaming',
        list([
            !noGameMode && mode,
            'Heat throttles performance: remove a thick case and avoid charging while playing.',
            'Lower in-game resolution before frame rate.',
            'A phone cooler or controller helps more than any “game booster” app.'
        ]) + (noGameMode ? unavailable('Game Mode needs a newer iOS than this iPhone can run.') : '')
    );
}

export function renderExtras(p: Profile): string {
    const own = modelTips(p);
    let selling = [
        'Back up, then remove your Google and maker accounts so factory reset protection does not lock the next owner out.',
        'Factory reset from Settings, and remove the SIM, memory card or eSIM.'
    ];
    if (isIphone(p)) {
        selling = [
            'Back up, then Settings ➔ General ➔ Transfer or Reset ➔ Erase All Content and Settings.',
            'Sign out of your Apple Account so Activation Lock is removed.',
            'Unpair watches and remove the SIM or eSIM.'
        ];
    } else if (!hasGoogle(p)) {
        selling = [
            'Back up, then sign out of your HUAWEI ID so the phone is not locked to you.',
            'Factory reset from Settings, and remove the SIM, memory card or eSIM.'
        ];
    }
    return [
        own.length ? step(`Your ${modelOf(p)?.name ?? 'model'}`, list(own)) : '',
        step(`Only on ${BRANDS[p.brand].name}`, list(BRANDS[p.brand].tips)),
        wants(p, 'focus') ? focusStep(p) : '',
        wants(p, 'camera') ? cameraStep(p) : '',
        wants(p, 'gaming') ? gamingStep(p) : '',
        step('Selling or giving it away', list(selling))
    ].join('');
}
