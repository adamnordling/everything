// Optional Windows tweaks, split into everyday ones and situational experiments.
import { type Profile, isLegacyGpu, isReady } from './hardwareData';
import { command, link, list, needsHardware, note, step, undo, warn } from './ui';

const SYSTEM_PROFILE = 'HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile';
const HVCI_KEY = 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\DeviceGuard\\Scenarios\\HypervisorEnforcedCodeIntegrity';
const MEMORY_KEY = 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Memory Management';

const reg = (key: string, value: string, type: 'REG_DWORD' | 'REG_SZ', data: string | number): string =>
    `reg add "${key}" /v "${value}" /t ${type} /d ${type === 'REG_SZ' ? `"${data}"` : data} /f`;

const tweak = (title: string, why: string, apply: string, revert: string, revertText: string): string =>
    step(title, note(why) + command('PowerShell (Admin)', apply) + undo(revertText, revert));

const trade = (gain: string, cost: string): string =>
    `<strong>Gain:</strong> ${gain}<br><strong>Cost:</strong> ${cost}`;

/** "What it does" table shown above a command. */
const explain = (rows: Array<[what: string, why: string]>): string =>
    `<dl class="wo-explain">${rows.map(([what, why]) => `<dt>${what}</dt><dd>${why}</dd>`).join('')}</dl>`;

function power(p: Profile): string {
    const aspmAndUsb =
        'powercfg /setacvalueindex SCHEME_CURRENT 501a4d13-42af-4429-9fd1-a8218c268e20 ee12f906-d277-404b-b6da-e5fa1a576df5 0; powercfg /setacvalueindex SCHEME_CURRENT 2a737441-1930-4402-8d77-b2bebba308a3 48e6b7a6-50f5-4782-a5d4-53bb8f07e226 0';
    const hiberboot = (v: number): string =>
        reg('HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Power', 'HiberbootEnabled', 'REG_DWORD', v);
    const never = ['monitor', 'standby', 'disk', 'hibernate'].map(n => `powercfg /change ${n}-timeout-ac 0`).join('; ');
    const resets = 'Resets all power plans to Windows defaults (this also removes custom plans).';
    const laptop = p.form === 'laptop';

    const does = explain([
        [
            `Never sleep or turn off the screen${laptop ? ' on the charger' : ''}`,
            laptop
                ? 'A download, update or game is not cut off because you walked away. On battery it still sleeps as before.'
                : 'A download, update or render is not cut off. Turn the screen off yourself, especially an OLED.'
        ],
        [
            `PCI Express power saving off${laptop ? ' on the charger' : ''}`,
            'The link to the graphics card and SSD stays awake, which avoids small hitches when it wakes. Uses a little more power.'
        ],
        [
            `USB selective suspend off${laptop ? ' on the charger' : ''}`,
            'Stops Windows putting your mouse, keyboard, headset or DAC to sleep, which causes dropouts and a laggy first movement.'
        ],
        laptop
            ? [
                  'Fast Startup off',
                  'Shut down then really shuts down. Fast Startup keeps old system state, which causes odd driver and USB bugs. Booting takes a few seconds longer.'
              ]
            : [
                  'Hibernation (and Fast Startup) off',
                  `Frees several GB on your Windows drive and makes shut down a real shut down. You lose the Hibernate button.${p.disk === 'hdd' ? ' On your hard drive, booting will be noticeably slower: keep it if that bothers you.' : ''}`
              ]
    ]);

    const why = note(
        laptop
            ? '<strong>For your laptop</strong> only the plugged-in side changes. Switching these off on battery would drain it and heat it in your bag, so battery behaviour is left alone.'
            : '<strong>For your desktop</strong> there is no battery to protect, so power saving that causes hitches can go. The cost is a slightly higher idle power bill.'
    );

    if (laptop) {
        const lid =
            'powercfg /setacvalueindex SCHEME_CURRENT 4f971e89-eebd-4455-a8de-9e59040e7347 5ca83367-6e45-459f-a27b-476b1d01c936 0; powercfg /setactive SCHEME_CURRENT';
        return (
            step(
                'Power: no sleep while plugged in',
                why +
                    does +
                    command(
                        'PowerShell (Admin)',
                        `${never}; ${aspmAndUsb}; ${hiberboot(0)}; powercfg /setactive SCHEME_CURRENT`
                    ) +
                    undo(resets, `powercfg -restoredefaultschemes; ${hiberboot(1)}`)
            ) +
            step(
                'Optional: closing the lid does nothing (on the charger only)',
                warn('A running laptop in a bag overheats. Only for a laptop used closed at a desk.') +
                    command('PowerShell (Admin)', lid)
            )
        );
    }
    return step(
        'Power: no sleep, no Fast Startup',
        why +
            does +
            command(
                'PowerShell (Admin)',
                `${never}; ${aspmAndUsb}; powercfg /hibernate off; powercfg /setactive SCHEME_CURRENT`
            ) +
            undo(resets, 'powercfg /hibernate on; powercfg -restoredefaultschemes')
    );
}

function network(p: Profile): string {
    const eth = p.net !== 'wifi';
    const wifi = p.net !== 'ethernet';
    return step(
        'Network adapter',
        note(
            'Why: power-saving modes and background Wi-Fi scanning can cause ping spikes. How: right-click Start ➔ Device Manager ➔ Network adapters ➔ right-click your adapter ➔ Properties ➔ Advanced tab. Not every adapter has every option.'
        ) +
            list([
                eth && 'Ethernet: Energy Efficient Ethernet / Green Ethernet <strong>Disabled</strong>.',
                wifi && 'Wi-Fi: Preferred band <strong>5 GHz</strong> (or 6 GHz) if your router has it.',
                wifi && 'Wi-Fi: Roaming aggressiveness <strong>Medium-low</strong>.',
                wifi &&
                    p.form === 'desktop' &&
                    'Power Management tab: untick “allow the computer to turn off this device”.'
            ]) +
            undo('Set the same options back to their previous values, or reinstall the adapter driver.')
    );
}

function visuals(p: Profile): string {
    const personalize = 'HKCU\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize';
    const set = (transparency: number, menu: number, kill: number): string =>
        [
            reg(personalize, 'EnableTransparency', 'REG_DWORD', transparency),
            reg('HKCU\\Control Panel\\Desktop', 'MenuShowDelay', 'REG_SZ', menu),
            reg('HKLM\\SYSTEM\\CurrentControlSet\\Control', 'WaitToKillServiceTimeout', 'REG_SZ', kill)
        ].join('; ');
    const weak =
        p.ram === 4 || p.disk === 'hdd' || p.gpu === 'intel-hd' || p.cpu === 'intel-old' || p.cpu === 'amd-old';
    return step(
        'Snappier desktop: visual effects',
        note(
            weak
                ? '<strong>Recommended for your PC:</strong> on older hardware, animations and blur visibly slow down windows and menus.'
                : 'Your PC draws these effects easily, so this is about taste: windows open and close instantly instead of animating. No effect on games.'
        ) +
            note(
                'Press <kbd>Win</kbd>+<kbd>R</kbd>, type <code>SystemPropertiesPerformance</code> and press Enter. Then:'
            ) +
            `<div class="wo-visual">
                <strong>A. One-click strip</strong>
                <p>Select <strong>“Adjust for best performance”</strong>. This unticks all 17 fade, shadow and slide animations.</p>
                <strong>B. Tick ONLY these 3 again</strong>
                <ul>
                    <li>☑ Smooth edges of screen fonts</li>
                    <li>☑ Show thumbnails instead of icons</li>
                    <li>☑ Show window contents while dragging</li>
                </ul>
                <p>Then press <strong>Apply</strong>.</p>
            </div>` +
            note(
                '<strong>C.</strong> This command turns transparency off, opens menus at once and closes hung services sooner at shutdown:'
            ) +
            command('PowerShell (Admin): transparency off, faster menus', set(0, 10, 3000)) +
            undo('Also choose “Let Windows choose” in the dialog.', set(1, 400, 5000))
    );
}

function gameDvr(): string {
    const set = (v: number): string =>
        `${reg('HKCU\\System\\GameConfigStore', 'GameDVR_Enabled', 'REG_DWORD', v)}; ${reg('HKCU\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\GameDVR', 'AppCaptureEnabled', 'REG_DWORD', v)}`;
    const policy = 'HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\GameDVR';
    return tweak(
        'Background game recording off',
        'Why: Windows can record your gameplay in the background, which costs some performance. Game Bar stays installed, but you can no longer record clips with it.',
        `${set(0)}; ${reg(policy, 'AllowGameDVR', 'REG_DWORD', 0)}`,
        `${set(1)}; reg delete "${policy}" /v AllowGameDVR /f`,
        'Turns recording back on.'
    );
}

function pagefile(p: Profile): string {
    const tiers: Array<[ram: number, label: string, advice: string]> = [
        [4, '4 GB or less', 'Automatic. Windows leans on the pagefile constantly; limiting it crashes programs.'],
        [8, '6–12 GB', 'Automatic. Games and a browser together can pass your memory.'],
        [16, '16–24 GB', 'Automatic. A fixed 8–16 GB is possible, with little to gain.'],
        [32, '32–48 GB', 'Automatic, or fixed 4–8 GB if drive space is tight.'],
        [64, '64 GB or more', 'Automatic, or fixed 4 GB. Memory is rarely the limit.']
    ];
    const table = explain(
        tiers.map(([ram, label, advice]) =>
            ram === p.ram ? [`<strong>▶ ${label} (you)</strong>`, `<strong>${advice}</strong>`] : [label, advice]
        )
    );

    const about = note(
        'The pagefile is space on your drive that Windows uses when memory runs short, and where it saves details after a blue screen. <strong>Never turn it off:</strong> programs then crash when memory fills, even with plenty of RAM, because some reserve far more than they use. Microsoft’s advice is to let Windows manage it.'
    );

    let verdict = 'Set your memory size at the top to see what fits you.';
    if (p.ram && p.ram <= 8) {
        verdict = `<strong>For you: leave it automatic.</strong> With this little memory it is in real use. ${p.disk === 'hdd' ? 'It is slow on a hard drive: an SSD or more RAM helps far more than any setting.' : 'More RAM is the real fix if programs feel slow.'}`;
    } else if (p.ram >= 16) {
        verdict = `<strong>For you: automatic is the recommendation.</strong> ${p.disk === 'hdd' ? 'On a hard drive a fixed size also stops the file breaking into pieces as it grows.' : 'On an SSD, a fixed size gains no speed.'} Fix it only if you want to control how much drive space it takes.`;
    }

    if (p.ram < 16) {
        return step(
            'Pagefile: leave it automatic',
            about +
                table +
                note(verdict) +
                note(
                    'Check: <kbd>Win</kbd>+<kbd>R</kbd> ➔ <code>SystemPropertiesAdvanced</code> ➔ Performance ➔ Advanced ➔ Virtual memory ➔ “Automatically manage” should be ticked.'
                )
        );
    }

    const size: [min: number, max: number] =
        p.ram >= 64 ? [4096, 4096] : p.ram >= 32 || p.disk === 'hdd' ? [4096, 8192] : [8192, 16384];
    const [min, max] = size;
    const range = min === max ? `${min / 1024} GB` : `${min / 1024}–${max / 1024} GB`;
    const auto = (on: boolean): string =>
        `Get-CimInstance Win32_ComputerSystem | Set-CimInstance -Property @{AutomaticManagedPagefile=$${on ? 'True' : 'False'}}`;

    return step(
        'Pagefile',
        about +
            table +
            note(verdict) +
            `<details class="wo-details"><summary>Optional: fix it at ${range}</summary>
                ${warn('Cost: if programs ever need more than this, they crash instead of Windows growing the file. Go back to automatic if you see “out of memory”. Restart afterwards.')}
                ${command('PowerShell (Admin)', `${auto(false)}; Set-ItemProperty -Path "${MEMORY_KEY}" -Name "PagingFiles" -Value @("C:\\pagefile.sys ${min} ${max}") -Type MultiString`)}
                ${undo('Hands the pagefile back to Windows.', `${auto(true)}; Remove-ItemProperty -Path '${MEMORY_KEY}' -Name 'PagingFiles' -ErrorAction SilentlyContinue`)}
            </details>`
    );
}

/** Free speed that WinUtil cannot do for you. */
function startupApps(): string {
    return step(
        'Startup apps: free, do this',
        note(
            'Settings ➔ Apps ➔ Startup: switch off what you do not need the moment you log in. Nothing is uninstalled, and it is the clearest speed-up for booting. Run it again after installing your programs.'
        )
    );
}

function experiments(p: Profile): string {
    const old = p.cpu === 'intel-old' || p.cpu === 'amd-old' || isLegacyGpu(p.gpu);
    const desktop = p.form === 'desktop';
    const parts: string[] = [];

    if (!old) {
        parts.push(
            step(
                'MSI interrupt mode',
                note(
                    trade(
                        'Can reduce stutter and audio crackle. Modern drivers usually have it on already, so check before changing.',
                        'A wrong device can stop Windows booting. Create a restore point, tick MSI for the graphics card and network adapter only, never a storage controller.'
                    ) + ' Run the tool as administrator, Apply and restart.'
                ) +
                    `<div class="links-action-bar">${link('MSI utility v3', 'https://forums.guru3d.com/threads/windows-line-based-vs-message-signaled-based-interrupts-msi-tool.378044/')}</div>` +
                    undo(
                        'Untick MSI for the device, Apply, restart. If Windows does not start, use Safe Mode or System Restore.'
                    )
            )
        );
    }

    const games = `${SYSTEM_PROFILE}\\Tasks\\Games`;
    const mmcss = (throttle: number, responsiveness: number, priority: number, category: string, io: string): string =>
        [
            reg(SYSTEM_PROFILE, 'NetworkThrottlingIndex', 'REG_DWORD', throttle),
            reg(SYSTEM_PROFILE, 'SystemResponsiveness', 'REG_DWORD', responsiveness),
            reg(games, 'GPU Priority', 'REG_DWORD', 8),
            reg(games, 'Priority', 'REG_DWORD', priority),
            reg(games, 'Scheduling Category', 'REG_SZ', category),
            reg(games, 'SFIO Priority', 'REG_SZ', io)
        ].join('; ');
    const throttling = 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\Power\\PowerThrottling';
    parts.push(
        tweak(
            'Multimedia scheduler priorities',
            trade(
                'Removes the network limit Windows applies while audio or video plays, and raises priority for games that ask for it. Hard to measure.',
                `Background programs get a little less processor time.${desktop ? ' Also turns off power throttling, so idle power use rises.' : ''}`
            ),
            mmcss(4294967295, 10, 6, 'High', 'High') +
                (desktop ? `; ${reg(throttling, 'PowerThrottlingOff', 'REG_DWORD', 1)}` : ''),
            mmcss(10, 20, 2, 'Medium', 'Normal') +
                (desktop ? `; reg delete "${throttling}" /v PowerThrottlingOff /f` : ''),
            'Restores the Windows defaults.'
        )
    );

    const priority = (v: number): string =>
        reg('HKLM\\SYSTEM\\CurrentControlSet\\Control\\PriorityControl', 'Win32PrioritySeparation', 'REG_DWORD', v);
    parts.push(
        tweak(
            'Foreground app time slices',
            trade(
                'Almost none: Windows already favours the program in front.',
                'None known. It is here because many guides recommend it.'
            ),
            priority(38),
            priority(2),
            'Restores the default.'
        )
    );

    if (p.os === 'win11') {
        const kernel = 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\kernel';
        parts.push(
            tweak(
                'Windows 11 timer resolution',
                trade(
                    'Fixes stutter in some older games on Windows 11.',
                    `More power use${p.form === 'laptop' ? ' and shorter battery life' : ''}. Skip it if your games run fine. Restart afterwards.`
                ),
                reg(kernel, 'GlobalTimerResolutionRequests', 'REG_DWORD', 1),
                `reg delete "${kernel}" /v GlobalTimerResolutionRequests /f`,
                'Restores per-program timers.'
            )
        );
    }

    const hvci = (v: number): string => `Set-ItemProperty -Path "${HVCI_KEY}" -Name "Enabled" -Value ${v} -Type DWord`;
    parts.push(
        step(
            'Memory integrity (HVCI) off',
            warn(
                '<strong>Gain: a few percent in some games. Cost: lower security.</strong> Memory integrity checks drivers inside a protected area and blocks malicious ones. Some anti-cheats require it on. Restart afterwards.'
            ) +
                command('PowerShell (Admin)', hvci(0)) +
                undo('Turns it back on after a restart.', hvci(1))
        ),
        tweak(
            'NTFS short names and access times',
            trade(
                'Slightly less disk bookkeeping; noticeable only with very many small files.',
                'Very old installers may fail without short names.'
            ),
            'fsutil behavior set disable8dot3 1; fsutil behavior set disablelastaccess 1',
            'fsutil behavior set disable8dot3 2; fsutil behavior set disablelastaccess 2',
            'Restores the Windows defaults.'
        )
    );

    if (desktop && (p.disk === 'nvme' || p.disk === 'sata-ssd')) {
        const maintenance = 'HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Schedule\\Maintenance';
        parts.push(
            tweak(
                'Automatic maintenance off',
                trade(
                    'Maintenance cannot start during a short break from the keyboard.',
                    '<strong>Scheduled Defender scans and SSD TRIM stop too</strong>; you must run them yourself. Not worth it for most people.'
                ),
                reg(maintenance, 'MaintenanceDisabled', 'REG_DWORD', 1),
                `reg delete "${maintenance}" /v MaintenanceDisabled /f`,
                'Turns maintenance back on.'
            )
        );
    }

    return `<details class="wo-details">
        <summary>Trade-offs: each has a price, read before running</summary>
        ${note('None of these is needed. If you try one, change one at a time and check your games before the next. Only the ones that apply to your PC are listed.')}
        <div class="wo-body">${parts.join('')}</div>
    </details>`;
}

export function renderTweaks(p: Profile): string {
    if (!isReady(p)) return needsHardware();
    const laptop = p.form === 'laptop';
    const apps = step(
        'Apps and peripherals',
        list([
            'Audio: <code>mmsys.cpl</code> ➔ your device ➔ Advanced ➔ <strong>24-bit, 48000 Hz</strong>.',
            p.disk === 'hdd' &&
                'Hard drive: keep scheduled defragmentation on, and remove game folders from <em>Indexing Options</em>.',
            (p.disk === 'nvme' || p.disk === 'sata-ssd') &&
                'SSD: <code>fsutil behavior query DisableDeleteNotify</code> should show <strong>0</strong> (TRIM on).',
            laptop
                ? 'Keep browser hardware acceleration <strong>on</strong>; it saves battery and heat.'
                : 'If video on a second monitor makes games stutter, try turning hardware acceleration off in Discord or the browser.',
            'Mouse polling: <strong>1000 Hz</strong> is plenty; 4K or 8K costs processor time.',
            laptop
                ? 'Lighter control apps than the maker’s suite: G-Helper (ASUS), Lenovo Legion Toolkit (Lenovo).'
                : 'Lighter than vendor suites: FanControl and OpenRGB.'
        ])
    );
    return startupApps() + power(p) + visuals(p) + gameDvr() + network(p) + pagefile(p) + apps + experiments(p);
}
