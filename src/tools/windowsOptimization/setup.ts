// Downloads, BIOS and Windows installation: everything up to the first boot.
import { escapeHtml as esc } from '../../core/dom';
import { renderBiosSettings } from './biosSettings';
import { CHECKED, adaptersOf, driverAdvice } from './gpuDrivers';
import { type Profile, isAmdCpu, isReady, supportsWin11 } from './hardwareData';
import { DDU_URL, command, link, list, machineName, needsHardware, note, search, step, warn, windowsName } from './ui';

const BOARD_SUPPORT: Partial<Record<Profile['maker'], [flashTool: string, url: string]>> = {
    asus: ['EZ Flash', 'https://www.asus.com/support/'],
    msi: ['M-Flash', 'https://www.msi.com/support/download'],
    gigabyte: ['Q-Flash', 'https://www.gigabyte.com/Support'],
    asrock: ['Instant Flash', 'https://www.asrock.com/support/index.asp']
};

/** A branded PC or laptop: firmware and drivers come from its maker, not a board vendor. */
const isBranded = (p: Profile): boolean => p.form === 'laptop' || p.maker === 'oem';

const names = (p: Profile, key: 'GPU' | 'WIFI' | 'ETHERNET'): string[] =>
    (p.scan[key] ?? '').split(' + ').filter(Boolean);

function graphicsDrivers(p: Profile): string {
    const cards = adaptersOf(p).map(({ name, id }) => {
        const a = driverAdvice(p, id, esc(name));
        if (!a) return '';
        return `<div class="wo-driver">
            <div class="wo-row"><strong>${esc(name)}</strong><div class="links-action-bar">${a.links.map(([label, url]) => link(label, url)).join('')}</div></div>
            <dl>
                <dt>Get</dt><dd>${a.pick}</dd>
                <dt>Version</dt><dd>${a.version}</dd>
                <dt>Why</dt><dd>${a.why}</dd>
                <dt>Updating</dt><dd>${a.updates}</dd>
            </dl>
            ${list(a.steps, 'ol')}
        </div>`;
    });

    if (!cards.some(Boolean)) {
        return step('Graphics driver', note('Run the scan or choose your graphics above to see which driver to get.'));
    }
    return step(
        'Graphics driver',
        `${cards.join('')}${note(`Version numbers were checked in ${CHECKED}. If the maker offers something newer for your card, take that.`)}`
    );
}

export function renderDownloads(p: Profile): string {
    const os = windowsName(p);
    const machine = machineName(p);
    const rows: string[] = [];
    const row = (what: string, about: string, buttons: string): void => {
        rows.push(
            `<div class="wo-download"><span><strong>${what}</strong><small>${about}</small></span><div class="links-action-bar">${buttons}</div></div>`
        );
    };

    const iso = p.os === 'win11' ? 'windows11' : 'windows10ISO';
    row(
        `${os} installer`,
        'The official Windows file from Microsoft. Choose “Disk image (ISO)” and your language.',
        link(`${os} ISO`, `https://www.microsoft.com/software-download/${iso}`)
    );
    row(
        'Rufus',
        'A small free program that turns the ISO file into a bootable USB stick (used in section 3).',
        link('Rufus', 'https://rufus.ie/')
    );

    if (!machine) {
        row(
            'DDU (Display Driver Uninstaller)',
            'Removes old graphics drivers before installing the new one (section 4).',
            link('Download DDU', DDU_URL)
        );
        return `${step('Windows', rows.join(''))}
            ${note('<strong>Run the scan at the top</strong> to get search buttons for your exact BIOS, network and audio drivers.')}
            ${graphicsDrivers(p)}`;
    }

    row(
        'DDU (Display Driver Uninstaller)',
        'Removes old graphics drivers completely before you install the new one (used in section 4). You will be offline then, so download it now.',
        link('Download DDU', DDU_URL)
    );

    const installed = [p.scan['BIOS'], p.scan['BIOSDATE']].filter(Boolean).join(', ');
    row(
        `BIOS for ${esc(machine)}`,
        `The firmware of the computer itself.${installed ? ` You have ${esc(installed)}.` : ''} Take the newest version that is not marked beta.`,
        search('Search BIOS', machine, 'BIOS update download')
    );

    const network = [...names(p, 'WIFI'), ...names(p, 'ETHERNET')];
    const networkAbout =
        'The one you must not forget: a fresh Windows may have no internet without it. Take your PC or board maker’s version, or the chip maker’s.';
    network.forEach(adapter => {
        row(`Network: ${esc(adapter)}`, networkAbout, search('Search driver', adapter, os, 'driver download'));
    });
    if (!network.length) row('Network driver', networkAbout, search('Search driver', machine, os, 'network driver'));

    const chipsetAbout =
        'Tells Windows how to run the board: power saving, USB and PCIe. Install it before the others.';
    if (isAmdCpu(p.cpu) && p.cpu !== 'amd-old') {
        row(
            'AMD chipset driver',
            `${chipsetAbout} Get it from AMD: search for your chipset (the B550, X670… in your board name).`,
            search('Search', p.scan['MOBO'] ?? machine, 'AMD chipset driver', os) +
                link('AMD', 'https://www.amd.com/en/support/download/drivers.html')
        );
    } else if (!isAmdCpu(p.cpu) && p.cpu !== 'unknown' && p.cpu !== 'intel-old') {
        row(
            'Intel chipset and Management Engine',
            `${chipsetAbout} Get both from your maker’s support page; the newest is not always needed.`,
            search('Search', machine, 'chipset Management Engine driver', os)
        );
    }

    const audio = p.scan['AUDIO'];
    row(
        audio ? `Audio: ${esc(audio)}` : 'Audio driver',
        'Windows plays sound without it. Get the maker’s version if a jack or microphone does not work, or for its sound settings.',
        search('Search driver', machine, 'audio driver', os)
    );

    if (isBranded(p)) {
        row(
            'Touchpad, hotkeys and other maker drivers',
            'Makes gestures, the Fn keys, screen brightness and fan modes work.',
            search('Support page', machine, 'drivers support', os)
        );
        const serial = p.scan['SERIAL'];
        if (serial) {
            row(
                'Serial number',
                'Maker support pages ask for it to show the right downloads.',
                `<button type="button" class="btn-text-link copy-btn-trigger" data-copy="${esc(serial)}">Copy serial</button>`
            );
        }
    }

    return `${step('Save these to the USB stick or a second drive', rows.join(''))}
        ${graphicsDrivers(p)}
        ${note('Only download from the maker of your hardware. Skip “driver updater” programs and sites that show up in search results.')}`;
}

export function renderBios(p: Profile): string {
    if (!isReady(p)) return needsHardware();
    const branded = isBranded(p);
    const machine = machineName(p);
    const support = BOARD_SUPPORT[p.maker];
    const old = p.cpu === 'intel-old' || p.cpu === 'amd-old';

    const flash = branded
        ? [
              'Plug in the charger and keep the battery above 30%.',
              'Open your maker’s support page with the button above and enter your model or serial number.',
              'Download the newest BIOS for <strong>your exact model</strong>.',
              'Close all programs and run the file. The PC restarts and shows a progress bar. <strong>Never force it off</strong>, even if it takes several minutes.'
          ]
        : [
              'Find your board’s name and revision (printed on the board; the scan shows the name).',
              'Download the newest non-beta BIOS for <strong>that exact board</strong> and unzip it.',
              'Format a USB stick as <strong>FAT32</strong> (right-click the stick ➔ Format) and copy the BIOS file to it. Some ASUS and ASRock boards need the included rename tool run first.',
              'Restart and tap <kbd>Delete</kbd> or <kbd>F2</kbd> to enter the BIOS.',
              `Open <strong>${support?.[0] ?? 'the flash utility'}</strong>, pick the file and wait. <strong>Do not power off.</strong> The PC may restart a few times.`
          ];

    const buttons =
        (machine ? search(`Search BIOS for ${machine}`, machine, 'BIOS update download') : '') +
        (!branded && support ? link('Official support', support[1]) : '');

    let ram = '';
    if (p.sticks === 1) {
        ram = warn(
            p.form === 'laptop'
                ? '<strong>One memory module.</strong> Memory works in pairs: if your laptop has a free slot, a matching second module can raise performance a lot. Check the model’s manual; some memory is soldered.'
                : '<strong>One memory stick.</strong> Memory works in pairs: a matching second stick can raise performance a lot.'
        );
    } else if (p.sticks === 2 && !branded) {
        ram = note(
            '<strong>RAM slots:</strong> two sticks usually belong in <strong>A2 and B2</strong>, the second and fourth slot counted from the processor. In other slots the memory can be unstable at full speed. Your board manual has a picture.'
        );
    }

    return `
        ${note('A BIOS update fixes stability and compatibility problems in the computer itself. Do it before reinstalling, while Windows still works.')}
        ${p.cpu === 'intel-13' && p.form === 'desktop' ? warn('<strong>13th / 14th Gen desktop:</strong> update the BIOS even if everything seems fine. Microcode 0x12F or newer addresses a voltage fault that can permanently damage the processor.', 'danger') : ''}
        ${old ? warn('This is older hardware. If it runs fine, a BIOS update is optional: an interrupted flash can leave the PC dead.') : ''}
        ${p.scan['BITLOCKER'] === 'On' ? warn('<strong>BitLocker is on.</strong> Save your recovery key first (account.microsoft.com/devices/recoverykey), then suspend BitLocker (search “BitLocker” in Start ➔ Suspend protection) before flashing or changing boot settings.', 'danger') : ''}
        ${step(
            'How to update it',
            `${p.scan['BIOS'] ? note(`Installed now: <strong>${esc(p.scan['BIOS'])}</strong> ${esc(p.scan['BIOSDATE'] ?? '')}. If the support page offers nothing newer, skip to the settings below.`) : ''}
            <div class="links-action-bar">${buttons}</div>${list(flash, 'ol')}`
        )}
        ${step('Settings to check afterwards', renderBiosSettings(p))}
        ${ram}`;
}

export function renderInstall(p: Profile): string {
    const win11 = p.os === 'win11';
    const supported = supportsWin11(p.cpu);
    const legacy = p.scan['FIRMWARE'] === 'Legacy';
    const laptop = p.form !== 'desktop';

    const rufus = (
        [
            ['Device', 'Your USB stick (8 GB or more; everything on it is erased)'],
            ['Boot selection', `Press SELECT and choose the ${windowsName(p)} ISO you downloaded`],
            [
                'Partition scheme',
                legacy ? '<strong>MBR</strong> (this PC boots in legacy mode)' : '<strong>GPT</strong>'
            ],
            ['Target system', legacy ? '<strong>BIOS or UEFI</strong>' : '<strong>UEFI (non-CSM)</strong>'],
            ['File system', 'NTFS']
        ] as const
    )
        .map(
            ([k, v]) =>
                `<div class="rufus-setting-row"><span class="rufus-param">${k}:</span><span class="rufus-val">${v}</span></div>`
        )
        .join('');

    const dialog = list([
        win11 && supported === false
            ? 'Tick <strong>Remove requirement for 4GB+ RAM, Secure Boot and TPM 2.0</strong>: your PC does not meet them'
            : win11 &&
              'Leave the <strong>TPM / Secure Boot removal unticked</strong>: your PC meets them, and anti-cheats expect them',
        win11 && 'Tick <strong>Remove requirement for an online Microsoft account</strong>',
        'Tick <strong>Create a local account</strong> and type the user name you want',
        'Tick <strong>Disable data collection</strong> (skips the privacy questions)',
        laptop
            ? '<strong>Disable BitLocker device encryption:</strong> tick it for a laptop that stays home; leave it off if you travel with private files'
            : 'Tick <strong>Disable BitLocker automatic device encryption</strong>, so you cannot be locked out of your own drive'
    ]);

    const install = list(
        [
            'Shut down, plug in the stick and unplug the network cable. Stay offline during setup.',
            'Power on and tap the boot menu key (often <kbd>F8</kbd>, <kbd>F11</kbd> or <kbd>F12</kbd>), then pick the USB stick.',
            'Choose language and keyboard. When asked for a product key, click <em>I don’t have a product key</em> and pick the edition you owned before (usually Home or Pro).',
            'Choose <strong>Custom: Install Windows only</strong>.',
            'At “Where do you want to install Windows?”, delete the partitions <strong>of the Windows drive only</strong> (check the size so you do not delete a second drive), select the unallocated space and click Next.',
            !legacy &&
                'Only if setup refuses because the disk is MBR: press <kbd>Shift</kbd>+<kbd>F10</kbd> and type the commands below. <strong><code>clean</code> erases the whole selected disk</strong>, so check the number twice.'
        ],
        'ol'
    );

    return `
        ${warn('<strong>Installing erases the drive.</strong> First copy your files, game saves, browser bookmarks and 2FA recovery codes to another drive, and check they open.', 'danger')}
        ${p.cpu === 'unknown' ? warn('Set your processor at the top first; some choices here depend on it.') : ''}
        ${p.scan['FIRMWARE'] ? '' : warn('Before picking GPT: press <kbd>Win</kbd>+<kbd>R</kbd>, run <code>msinfo32</code> and check <strong>BIOS Mode</strong>. If it says <strong>Legacy</strong>, choose MBR and “BIOS or UEFI” instead, and leave CSM on.')}
        ${step('1. Make the USB stick with Rufus', `${note('Open Rufus and set it like this:')}${rufus}<div class="rufus-dialog-box">After you press <strong>START</strong>, Rufus asks a few questions:${dialog}</div>`)}
        ${step(
            '2. Start from the stick and install',
            install +
                (legacy
                    ? ''
                    : command(
                          'diskpart, one line at a time',
                          'diskpart\nlist disk\nselect disk X\nclean\nconvert gpt\nexit'
                      ))
        )}
        ${
            win11
                ? step(
                      '3. If setup still demands internet',
                      note(
                          'Press <kbd>Shift</kbd>+<kbd>F10</kbd>, type this line and press Enter. The PC restarts; stay offline and choose “I don’t have internet”. (Newer builds removed the older <code>BYPASSNRO</code> and <code>localonly</code> shortcuts.)'
                      ) +
                          command(
                              'Command Prompt in setup',
                              'reg add HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\OOBE /v BypassNRO /t REG_DWORD /d 1 /f && shutdown /r /t 0'
                          )
                  )
                : step(
                      '3. Finish setup',
                      note(
                          'Choose <em>I don’t have internet</em>, then <em>Continue with limited setup</em>, and turn the privacy switches off.'
                      )
                  )
        }
        ${note('<strong>Activation:</strong> a PC that was activated before reactivates by itself once online. Otherwise, or to move from Home to Pro, enter your key under Settings ➔ Activation.')}`;
}
